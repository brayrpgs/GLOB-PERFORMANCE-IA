export interface McpTool {
    name: string;
    description: string;
    inputSchema: {
        type: 'object';
        properties: Record<string, any>;
        required: string[];
    };
}

export interface McpRequest {
    method: string;
    params: {
        arguments: {
            name: string;
            arguments: Record<string, any>;
        };
    };
}

export interface McpResponse {
  success: boolean;
  statusCode?: number;
  content?: { type: 'text'; text: string }[];
  error?: string;
}