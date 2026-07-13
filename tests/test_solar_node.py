# tests/test_solar_node.py
import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from backend.models.solar_node import SolarNode

def test_node_initialization():
    """Test that a node initializes correctly."""
    node = SolarNode("Test_A", battery_capacity_wh=100, initial_charge_wh=50)
    
    assert node.house_id == "Test_A"
    assert node.battery_current == 50
    assert node.battery_max == 100
    print("✓ test_node_initialization passed")

def test_invalid_battery():
    """Test that invalid battery raises an error."""
    try:
        # This should fail: initial charge > capacity
        SolarNode("Test_B", battery_capacity_wh=100, initial_charge_wh=150)
        print("✗ test_invalid_battery failed (should have raised ValueError)")
    except ValueError:
        print("✓ test_invalid_battery passed")

def test_update_environment():
    """Test environment update."""
    node = SolarNode("Test_C", battery_capacity_wh=100, initial_charge_wh=50)
    result = node.update_environment(sun_intensity=0.5)
    
    assert result == True  # Should succeed
    assert node.battery_current >= 0  # Battery should be valid
    assert node.battery_current <= 100  # Battery should not exceed max
    print("✓ test_update_environment passed")

def test_get_status():
    """Test status retrieval."""
    node = SolarNode("Test_D", battery_capacity_wh=100, initial_charge_wh=75)
    status = node.get_status()
    
    assert status["id"] == "Test_D"
    assert status["battery_pct"] == 75.0
    assert status["is_online"] == True
    print("✓ test_get_status passed")

if __name__ == "__main__":
    """Run all tests."""
    print("Running SolarNode tests...\n")
    test_node_initialization()
    test_invalid_battery()
    test_update_environment()
    test_get_status()
    print("\nAll tests passed! ✓")