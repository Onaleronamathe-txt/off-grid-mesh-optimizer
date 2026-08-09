export class SimulationError extends Error {
  constructor(message, code, severity) {
    super(message);
    this.name = 'SimulationError';
    this.code = code;
    this.severity = severity;
  }
}

export const ERROR_CODES = {
  NODE_GENERATION_FAILED: 'NODE_GENERATION_FAILED',
  SIMULATION_OVERFLOW: 'SIMULATION_OVERFLOW',
  INVALID_PARAMS: 'INVALID_PARAMS',
  RENDER_FAILURE: '3D_RENDER_FAILURE',
  STATE_CORRUPTION: 'STATE_CORRUPTION',
};

export const handleError = (error) => {
  if (error instanceof SimulationError) {
    console.error(`[${error.code}] ${error.message}`);
    return {
      message: error.message,
      code: error.code,
      severity: error.severity,
      timestamp: new Date().toISOString(),
    };
  }

  console.error('Unexpected error:', error);
  return {
    message: 'An unexpected error occurred',
    code: 'UNKNOWN_ERROR',
    severity: 'high',
    timestamp: new Date().toISOString(),
  };
};