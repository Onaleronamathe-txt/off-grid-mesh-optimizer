# backend/services/mesh_optimizer.py
import logging
from typing import List, Tuple

logger = logging.getLogger(__name__)

class MeshOptimizer:
    """Handles intelligent power routing."""
    
    def __init__(self, high_threshold=70.0, low_threshold=30.0):
        """
        Initialize with thresholds.
        
        When a node reaches high_threshold%, it can donate power.
        When a node drops to low_threshold%, it requests power.
        """
        self.high_threshold = high_threshold
        self.low_threshold = low_threshold
        self.transfer_history = []
        
        logger.info(f"Optimizer initialized with thresholds {high_threshold}% / {low_threshold}%")
    
    def optimize_transfers(self, nodes):
        """
        Calculate which nodes should transfer power.
        
        Returns:
            List of tuples: (source_id, destination_id, amount_wh)
        """
        transfers = []
        
        try:
            # Get status of all nodes
            node_statuses = {node.house_id: node.get_status() for node in nodes}
            
            # Find donors (high battery) and receivers (low battery)
            donors = [
                (nid, status) for nid, status in node_statuses.items()
                if status["battery_pct"] >= self.high_threshold and status["is_online"]
            ]
            
            receivers = [
                (nid, status) for nid, status in node_statuses.items()
                if status["battery_pct"] <= self.low_threshold and status["is_online"]
            ]
            
            # Create transfers
            for receiver_id, receiver_status in receivers:
                if not donors:
                    break
                
                # Pick the donor with highest battery
                donors.sort(key=lambda x: x[1]["battery_pct"], reverse=True)
                donor_id = donors[0][0]
                
                # Transfer 8Wh
                transfers.append((donor_id, receiver_id, 8.0))
                logger.info(f"Planned transfer: {donor_id} -> {receiver_id}: 8.0Wh")
            
            return transfers
        
        except Exception as e:
            logger.error(f"Error during optimization: {str(e)}")
            return []
    
    def execute_transfers(self, nodes, transfers):
        """Execute planned transfers with error handling."""
        successful = 0
        
        for source_id, dest_id, amount in transfers:
            try:
                source = next((n for n in nodes if n.house_id == source_id), None)
                dest = next((n for n in nodes if n.house_id == dest_id), None)
                
                if not source or not dest:
                    logger.warning(f"Node not found: {source_id} or {dest_id}")
                    continue
                
                # Perform transfer
                source.battery_current -= amount
                dest.battery_current += amount
                successful += 1
                
            except Exception as e:
                logger.error(f"Transfer failed {source_id} -> {dest_id}: {str(e)}")
        
        return successful