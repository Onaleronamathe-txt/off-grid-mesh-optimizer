# ☀️ Off-Grid Mesh Optimizer

A smart grid simulation and optimization system for off-grid communities. This project simulates a network of solar-powered nodes (shacks/houses) that can share energy intelligently through a virtual mesh network.

![Python](https://img.shields.io/badge/Python-3.9+-blue.svg)
![FastAPI](https://img.shields.io/badge/FastAPI-0.95+-green.svg)
![React](https://img.shields.io/badge/React-18.0+-blue.svg)
![License](https://img.shields.io/badge/License-MIT-yellow.svg)

## 🎯 Project Overview

This system simulates an off-grid community where each node has:
- Solar panels for energy generation
- Battery storage
- Variable power demand
- Smart energy sharing capabilities

The **Mesh Optimizer** algorithm automatically routes power from high-battery nodes to low-battery nodes, ensuring the entire community stays powered.

## ✨ Features

### Core Engine
- **SolarNode Class**: Simulates individual nodes with solar generation, battery storage, and power demand
- **MeshOptimizer**: Intelligent power routing algorithm with configurable thresholds
- **Simulation Engine**: Hour-by-hour simulation with dynamic sun intensity
- **Error Handling**: Comprehensive validation and graceful failure recovery
- **Logging System**: Detailed logs for debugging and analysis

### API & Dashboard (Coming Soon)
- **FastAPI Backend**: RESTful API for simulation control
- **React Dashboard**: Interactive UI with live charts and metrics
- **Real-time Updates**: Watch the simulation run in real-time

## 🏗️ Project Structure
off-grid-mesh-optimizer/
├── backend/
│ ├── models/
│ │ └── solar_node.py # SolarNode class with validation
│ ├── services/
│ │ └── mesh_optimizer.py # Smart power routing logic
│ ├── utils/
│ │ └── logger.py # Logging configuration
│ └── simulation_engine.py # Main simulation orchestrator
├── config/
│ └── settings.py # Central configuration
├── tests/
│ └── test_solar_node.py # Unit tests
├── logs/ # Application logs
├── .env # Environment variables
├── .gitignore # Git ignore rules
├── requirements.txt # Python dependencies
└── README.md # This file


## 🚀 Quick Start

### Prerequisites
- Python 3.9 or higher
- Git
- (Optional) Node.js 16+ for React dashboard

### Clone the Repository

```bash
git clone https://github.com/Onaleronamate-txt/off-grid-mesh-optimizer.git
cd off-grid-mesh-optimizer

Set Up Python Virtual Environment
Windows:

bash
python -m venv venv
venv\Scripts\activate

macOS/Linux:
bash
python3 -m venv venv
source venv/bin/activate

Install Dependencies
bash
pip install -r requirements.txt

Run the Simulation
bash
python -m backend.simulation_engine

Example Output

2026-07-13 16:57:01,272 - __main__ - INFO - Simulation initialized with 3 nodes
2026-07-13 16:57:01,275 - __main__ - INFO - Starting simulation for 5 hours
2026-07-13 16:57:01,276 - __main__ - INFO - --- Hour 1 (Sun: 0.13) ---
2026-07-13 16:57:01,287 - __main__ - INFO - Shack_A: Battery 40.2% | Balance -9.81W | Status healthy
2026-07-13 16:57:01,287 - __main__ - INFO - Shack_B: Battery 55.3% | Balance -4.72W | Status healthy
2026-07-13 16:57:01,287 - __main__ - INFO - Shack_C: Battery 61.3% | Balance -8.70W | Status healthy

Testing 🧪
# Run all tests
python tests/test_solar_node.py

# Expected output:
# ✓ test_node_initialization passed
# ✓ test_invalid_battery passed
# ✓ test_update_environment passed
# ✓ test_get_status passed
# All tests passed! ✓

🔧 Configuration 
ENVIRONMENT=development
DEBUG=True
LOG_LEVEL=INFO
MAX_NODES=100
MAX_BATTERY_CAPACITY=500

🛠️ Technologies Used 

Backend:
Python 3.9+
FastAPI - Modern web framework
Pydantic - Data validation
Uvicorn - ASGI server
Python-dotenv - Environment management
Frontend (Coming Soon):
React 18
Material-UI
Axios
Recharts

📈 Roadmap 
Core simulation engine
SolarNode class with error handling
MeshOptimizer algorithm
Logging system
Unit tests
FastAPI REST API
React dashboard with real-time updates
Drag-and-drop node placement
Weather simulation (cloudy days, rain)
Export/Import simulation configurations
Network stress testing (50+ nodes)