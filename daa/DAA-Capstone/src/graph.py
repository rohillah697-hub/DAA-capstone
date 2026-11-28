"""
MINI COURIER PLANNER — Delivery Network Graph & Spatial Routing Engine (Python)
Design & Analysis of Algorithms Capstone Project

Implements:
1. Weighted, Undirected Graph Model using Adjacency List G = (V, E, W)
2. Graph Data Validation (Strictly non-negative weights, non-empty nodes, duplicate filtering)
3. Dijkstra's Single-Source Shortest-Path Algorithm: O((V + E) log V) via heapq
4. Shortest Path Reconstruction via Predecessor Tracking
5. Nearest-Neighbor TSP Tour Approximation Heuristic: O(k · (V + E) log V)
6. Leg-by-leg Road Breakdown & Cumulative Mileage Computation
"""

import heapq
from typing import List, Dict, Any, Tuple, Optional, Set

DEFAULT_NETWORK = {
    'nodes': [
        {'id': 'Depot', 'name': 'Central Logistics Hub (Origin/Return)', 'type': 'depot', 'x': 230, 'y': 40},
        {'id': 'C1', 'name': 'Customer Zone 1 (North Corridor)', 'type': 'customer', 'x': 80, 'y': 90},
        {'id': 'C2', 'name': 'Customer Zone 2 (Central Avenue)', 'type': 'customer', 'x': 230, 'y': 110},
        {'id': 'C3', 'name': 'Customer Zone 3 (East Industrial)', 'type': 'customer', 'x': 350, 'y': 150},
        {'id': 'C4', 'name': 'Customer Zone 4 (South Residential)', 'type': 'customer', 'x': 110, 'y': 180},
        {'id': 'C5', 'name': 'Customer Zone 5 (Outer Bypass/Ring)', 'type': 'customer', 'x': 380, 'y': 70}
    ],
    'edges': [
        {'source': 'Depot', 'target': 'C1', 'weight': 4.0, 'road': 'North Corridor'},
        {'source': 'Depot', 'target': 'C2', 'weight': 2.0, 'road': 'Central Avenue'},
        {'source': 'Depot', 'target': 'C5', 'weight': 6.0, 'road': 'Eastern Ring Road'},
        {'source': 'C1', 'target': 'C2', 'weight': 2.0, 'road': 'Crossway Boulevard'},
        {'source': 'C1', 'target': 'C4', 'weight': 2.0, 'road': 'West Arterial'},
        {'source': 'C2', 'target': 'C3', 'weight': 3.0, 'road': 'Market Expressway'},
        {'source': 'C2', 'target': 'C4', 'weight': 4.0, 'road': 'Midtown Link'},
        {'source': 'C3', 'target': 'C4', 'weight': 4.0, 'road': 'South Connector'},
        {'source': 'C3', 'target': 'C5', 'weight': 3.0, 'road': 'Harbor Passage'},
        {'source': 'C4', 'target': 'C5', 'weight': 5.0, 'road': 'Outer Bypass'}
    ]
}

def validate_graph(nodes: Any, edges: Optional[List[Dict[str, Any]]] = None) -> Dict[str, Any]:
    if isinstance(nodes, dict) and 'nodes' in nodes:
        edges = nodes.get('edges', [])
        nodes = nodes.get('nodes', [])

    errors = []
    node_set = set()

    if not isinstance(nodes, list) or len(nodes) == 0:
        errors.append("Graph must contain at least one location node.")
        return {'is_valid': False, 'errors': errors, 'clean_nodes': [], 'clean_edges': []}

    nodes = [{'id': n, 'name': n} if isinstance(n, str) else n for n in nodes]
    clean_nodes = []
    for idx, n in enumerate(nodes):
        if not isinstance(n, dict):
            errors.append(f"Node at index {idx} is invalid.")
            continue
        nid = str(n.get('id', '')).strip()
        if not nid:
            errors.append(f"Node at index {idx} has an empty or invalid ID.")
            continue
        if nid in node_set:
            errors.append(f"Duplicate node identifier detected: '{nid}'.")
            continue
        node_set.add(nid)
        clean_nodes.append({
            'id': nid,
            'name': n.get('name', nid),
            'type': n.get('type', 'depot' if 'depot' in nid.lower() else 'customer'),
            'x': float(n.get('x', 200)),
            'y': float(n.get('y', 100))
        })

    clean_edges = []
    seen_edge_keys = set()

    if isinstance(edges, list):
        for idx, e in enumerate(edges):
            if not isinstance(e, dict):
                errors.append(f"Edge at index {idx} is invalid.")
                continue
            src = str(e.get('source', '')).strip()
            tgt = str(e.get('target', '')).strip()
            raw_w = e.get('weight', e.get('distance_km'))

            if not src or not tgt:
                errors.append(f"Edge at index {idx} has missing source or target.")
                continue
            if src not in node_set:
                errors.append(f"Edge at index {idx} references unknown source node '{src}'.")
                continue
            if tgt not in node_set:
                errors.append(f"Edge at index {idx} references unknown target node '{tgt}'.")
                continue
            if src == tgt:
                errors.append(f"Edge at index {idx} is an invalid self-loop on node '{src}'.")
                continue

            try:
                weight = float(raw_w)
            except (ValueError, TypeError):
                errors.append(f"Edge between '{src}' and '{tgt}' has non-numeric weight.")
                continue

            if weight < 0:
                errors.append(f"Negative edge weight ({weight} km) between '{src}' and '{tgt}' is prohibited for Dijkstra.")
                continue
            if weight == 0:
                errors.append(f"Edge weight between '{src}' and '{tgt}' must be strictly greater than 0 km.")
                continue

            edge_key = f"{src}--{tgt}" if src < tgt else f"{tgt}--{src}"
            if edge_key in seen_edge_keys:
                # If duplicate edge, keep the smaller weight
                for existing in clean_edges:
                    k = f"{existing['source']}--{existing['target']}" if existing['source'] < existing['target'] else f"{existing['target']}--{existing['source']}"
                    if k == edge_key and weight < existing['weight']:
                        existing['weight'] = weight
                        existing['road'] = e.get('road', existing['road'])
                continue
            seen_edge_keys.add(edge_key)

            clean_edges.append({
                'source': src,
                'target': tgt,
                'weight': round(weight, 2),
                'road': str(e.get('road', e.get('road_name', f"{src}-{tgt} Road"))).strip()
            })

    return {
        'is_valid': len(errors) == 0,
        'errors': errors,
        'clean_nodes': clean_nodes,
        'clean_edges': clean_edges
    }

def build_adjacency_list(nodes=None, edges=None) -> Dict[str, Any]:
    if nodes is None:
        nodes = DEFAULT_NETWORK['nodes']
    if edges is None:
        edges = DEFAULT_NETWORK['edges']

    val = validate_graph(nodes, edges)
    if not val['is_valid']:
        raise ValueError(f"Graph validation failed: {'; '.join(val['errors'])}")

    adj = {n['id']: [] for n in val['clean_nodes']}
    node_map = {n['id']: n for n in val['clean_nodes']}

    for e in val['clean_edges']:
        adj[e['source']].append({'node': e['target'], 'weight': e['weight'], 'road': e['road']})
        adj[e['target']].append({'node': e['source'], 'weight': e['weight'], 'road': e['road']})

    for nid in adj:
        adj[nid].sort(key=lambda x: (x['weight'], x['node']))

    return {
        'nodes': val['clean_nodes'],
        'edges': val['clean_edges'],
        'node_map': node_map,
        'adj': adj,
        'node_count': len(val['clean_nodes']),
        'edge_count': len(val['clean_edges'])
    }

def dijkstra_shortest_path(graph: Dict[str, Any], source_node: str) -> Dict[str, Any]:
    if graph and 'adj' not in graph and 'nodes' in graph:
        graph = build_adjacency_list(graph.get('nodes'), graph.get('edges'))

    if not graph or 'adj' not in graph:
        raise ValueError("Invalid graph object provided to dijkstra_shortest_path.")

    src = str(source_node or '').strip()
    if src not in graph['adj']:
        return {
            'source': src,
            'is_valid_source': False,
            'error': f"Source node '{src}' does not exist in graph.",
            'distances': {},
            'paths': {},
            'predecessors': {},
            'reachable_nodes': [],
            'unreachable_nodes': list(graph['adj'].keys())
        }

    distances = {node: float('inf') for node in graph['adj']}
    predecessors = {node: None for node in graph['adj']}
    visited = set()

    distances[src] = 0.0
    # min-heap entries: (distance, node_id)
    heap = [(0.0, src)]

    while heap:
        d, u = heapq.heappop(heap)

        if u in visited:
            continue
        visited.add(u)

        for edge in graph['adj'].get(u, []):
            v = edge['node']
            w = edge['weight']

            if v in visited:
                continue

            candidate_dist = round(d + w, 4)
            current_dist = distances[v]

            should_relax = False
            if candidate_dist < current_dist:
                should_relax = True
            elif candidate_dist == current_dist and current_dist != float('inf'):
                # Deterministic tie-breaker: prefer predecessor with smaller alphabetical ID
                pred = predecessors[v]
                if pred and u < pred:
                    should_relax = True

            if should_relax:
                distances[v] = candidate_dist
                predecessors[v] = u
                heapq.heappush(heap, (candidate_dist, v))

    paths = {}
    reachable_nodes = []
    unreachable_nodes = []

    for node in graph['adj']:
        if distances[node] == float('inf'):
            paths[node] = []
            unreachable_nodes.append(node)
        else:
            path = []
            curr = node
            while curr is not None:
                path.insert(0, curr)
                curr = predecessors[curr]
            paths[node] = path
            reachable_nodes.append(node)

    reachable_nodes.sort(key=lambda n: (distances[n], n))
    unreachable_nodes.sort()

    return {
        'source': src,
        'is_valid_source': True,
        'distances': distances,
        'paths': paths,
        'predecessors': predecessors,
        'reachable_nodes': reachable_nodes,
        'unreachable_nodes': unreachable_nodes,
        'reachable': reachable_nodes,
        'unreachable': unreachable_nodes
    }

def get_shortest_path(graph: Dict[str, Any], source_node: str, target_node: str) -> Dict[str, Any]:
    src = str(source_node or '').strip()
    tgt = str(target_node or '').strip()

    if not graph or 'adj' not in graph:
        return {'found': False, 'error': 'Invalid graph.', 'distance': float('inf'), 'path': []}
    if src not in graph['adj']:
        return {'found': False, 'error': f"Source node '{src}' does not exist.", 'distance': float('inf'), 'path': []}
    if tgt not in graph['adj']:
        return {'found': False, 'error': f"Target node '{tgt}' does not exist.", 'distance': float('inf'), 'path': []}

    if src == tgt:
        return {
            'source': src,
            'target': tgt,
            'found': True,
            'distance': 0.0,
            'path': [src],
            'legs': []
        }

    res = dijkstra_shortest_path(graph, src)
    dist = res['distances'].get(tgt, float('inf'))

    if dist == float('inf') or not res['paths'].get(tgt):
        return {
            'source': src,
            'target': tgt,
            'found': False,
            'distance': float('inf'),
            'path': [],
            'legs': [],
            'error': f"Target node '{tgt}' is unreachable from '{src}'."
        }

    path_nodes = res['paths'][tgt]
    legs = []
    for i in range(len(path_nodes) - 1):
        u = path_nodes[i]
        v = path_nodes[i + 1]
        edge = next((e for e in graph['adj'].get(u, []) if e['node'] == v), None)
        legs.append({
            'from': u,
            'to': v,
            'weight': edge['weight'] if edge else 0.0,
            'road': edge['road'] if edge else f"{u}-{v} Road"
        })

    return {
        'source': src,
        'target': tgt,
        'found': True,
        'distance': round(dist, 2),
        'path': path_nodes,
        'legs': legs
    }

def nearest_neighbor_tsp(graph: Dict[str, Any], depot_node: str = 'Depot', required_delivery_locations: List[str] = None) -> Dict[str, Any]:
    if graph and 'adj' not in graph and 'nodes' in graph:
        graph = build_adjacency_list(graph.get('nodes'), graph.get('edges'))

    if not graph or 'adj' not in graph:
        return {'success': False, 'error': 'Invalid graph topology.', 'tour': [], 'total_distance_km': 0.0, 'legs': []}

    depot = str(depot_node or 'Depot').strip()
    if depot not in graph['adj']:
        return {'success': False, 'error': f"Depot '{depot}' not in network.", 'tour': [], 'total_distance_km': 0.0, 'legs': []}

    raw_list = required_delivery_locations or []
    unknown_nodes = []
    unique_destinations = []
    dest_set = set()

    for item in raw_list:
        dest = str(item or '').strip()
        if not dest:
            continue
        if dest not in graph['adj']:
            unknown_nodes.append(dest)
            continue
        if dest == depot:
            continue
        if dest not in dest_set:
            dest_set.add(dest)
            unique_destinations.append(dest)

    if unknown_nodes:
        return {
            'success': False,
            'error': f"Unknown delivery destination(s) not in network: {', '.join(sorted(set(unknown_nodes)))}",
            'tour': [],
            'total_distance_km': 0.0,
            'legs': []
        }

    if not unique_destinations:
        return {
            'success': True,
            'depot': depot,
            'tour': [depot],
            'ordered_stops': [],
            'total_distance_km': 0.0,
            'legs': [],
            'full_tour_path': [depot],
            'stops_count': 0,
            'visited_locations': [],
            'is_heuristic': True,
            'message': 'No delivery locations requested. Vehicle remains at Depot.'
        }

    dijkstra_cache = {}
    def get_dijkstra(node):
        if node not in dijkstra_cache:
            dijkstra_cache[node] = dijkstra_shortest_path(graph, node)
        return dijkstra_cache[node]

    unvisited = set(unique_destinations)
    tour = [depot]
    legs = []
    current_node = depot
    total_distance = 0.0

    while unvisited:
        dijkstra_curr = get_dijkstra(current_node)
        nearest_node = None
        min_distance = float('inf')

        candidates = sorted(unvisited)
        for cand in candidates:
            d = dijkstra_curr['distances'].get(cand, float('inf'))
            if d < min_distance:
                min_distance = d
                nearest_node = cand

        if min_distance == float('inf') or not nearest_node:
            return {
                'success': False,
                'error': f"Network disconnected: Cannot reach remaining destination(s) [{', '.join(sorted(unvisited))}] from '{current_node}'.",
                'tour': tour,
                'total_distance_km': round(total_distance, 2),
                'legs': legs,
                'unreachable_locations': list(unvisited)
            }

        sub_path = dijkstra_curr['paths'].get(nearest_node, [current_node, nearest_node])
        leg_roads = []
        for r in range(len(sub_path) - 1):
            u = sub_path[r]
            v = sub_path[r + 1]
            edge = next((e for e in graph['adj'].get(u, []) if e['node'] == v), None)
            leg_roads.append(edge['road'] if edge else f"{u}-{v}")

        legs.append({
            'leg_index': len(legs) + 1,
            'from': current_node,
            'to': nearest_node,
            'distance': round(min_distance, 2),
            'cumulative_distance': round(total_distance + min_distance, 2),
            'path': sub_path,
            'road_names': leg_roads,
            'is_return_to_depot': False
        })

        total_distance += min_distance
        current_node = nearest_node
        tour.append(nearest_node)
        unvisited.remove(nearest_node)

    # Return to depot
    return_dijkstra = get_dijkstra(current_node)
    return_dist = return_dijkstra['distances'].get(depot, float('inf'))

    if return_dist == float('inf'):
        return {
            'success': False,
            'error': f"Closed-loop failure: Cannot return to '{depot}' from '{current_node}'.",
            'tour': tour,
            'total_distance_km': round(total_distance, 2),
            'legs': legs
        }

    return_path = return_dijkstra['paths'].get(depot, [current_node, depot])
    return_roads = []
    for r in range(len(return_path) - 1):
        u = return_path[r]
        v = return_path[r + 1]
        edge = next((e for e in graph['adj'].get(u, []) if e['node'] == v), None)
        return_roads.append(edge['road'] if edge else f"{u}-{v}")

    legs.append({
        'leg_index': len(legs) + 1,
        'from': current_node,
        'to': depot,
        'distance': round(return_dist, 2),
        'cumulative_distance': round(total_distance + return_dist, 2),
        'path': return_path,
        'road_names': return_roads,
        'is_return_to_depot': True
    })

    total_distance += return_dist
    tour.append(depot)

    full_tour_path = []
    for idx, leg in enumerate(legs):
        if idx == 0:
            full_tour_path.extend(leg['path'])
        else:
            full_tour_path.extend(leg['path'][1:])

    return {
        'success': True,
        'depot': depot,
        'tour': tour,
        'ordered_stops': tour[1:-1],
        'total_distance_km': round(total_distance, 2),
        'total_distance': round(total_distance, 2),
        'legs': legs,
        'full_tour_path': full_tour_path,
        'stops_count': len(unique_destinations),
        'delivery_stops_count': len(unique_destinations),
        'visited_locations': unique_destinations,
        'is_closed_loop': True,
        'is_heuristic': True,
        'heuristic_notice': 'Nearest Neighbor is a greedy approximation heuristic.',
        'complexity': {
            'time': f"O(k · (V + E) log V) where k = {len(unique_destinations)} delivery stops",
            'space': "O(V + E) for shortest-path predecessor tracking and Adjacency List"
        }
    }


def compute_all_pairs(graph: Dict[str, Any], subset_nodes: Optional[List[str]] = None) -> Dict[str, Any]:
    if graph and 'adj' not in graph and 'nodes' in graph:
        graph = build_adjacency_list(graph.get('nodes'), graph.get('edges'))
    nodes = subset_nodes or list(graph.get('adj', {}).keys())
    distances = {}
    paths = {}
    for node in nodes:
        res = dijkstra_shortest_path(graph, node)
        distances[node] = res['distances']
        paths[node] = res['paths']
    return {'distances': distances, 'paths': paths, 'nodes': nodes}

