export class SimulationError extends Error {
  constructor(
    message: string,
    public code: string,
    public severity: 'low' | 'medium' | 'high'
  ) {
    super(message);
    this.name = 'SimulationError';
  }
}

export const ERROR_CODES = {
  NODE_GENERATION_FAILED: 'NODE_GENERATION_FAILED',
  SIMULATION_OVERFLOW: 'SIMULATION_OVERFLOW',
  INVALID_PARAMS: 'INVALID_PARAMS',
  RENDER_FAILURE: '3D_RENDER_FAILURE',
  STATE_CORRUPTION: 'STATE_CORRUPTION',
} as const;

export const handleError = (error: unknown) => {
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
    severity: 'high' as const,
    timestamp: new Date().toISOString(),
  };
};