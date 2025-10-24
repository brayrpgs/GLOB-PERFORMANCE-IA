import { McpRequest, McpResponse } from '../types';
import { handleAnalyzeProject, handleGetProjectData } from './toolHandler'; 
import { analyzeProjectTool, getProjectDataTool } from '../tools';

// Handles incoming MCP requests dynamically.
export async function handleMcpRequest(request: McpRequest): Promise<McpResponse> {
    console.log('[LOG] → handleMcpRequest called with:', request);
    const { method, params } = request;

    // Only support calls for tools (this is a handler to intercept requests and delegate to the tool handler what are we going to do)
    if (method !== 'tools/call') {
        return { 
            success: false, 
            statusCode: 500, 
            error: `Error handling MCP's method` 
        }
    }

    const toolName = params.arguments?.name;
    const args = params.arguments?.arguments;

    if (!toolName) {
        return { 
            success: false, 
            statusCode: 500, 
            error: `Error handling MCP's tool` 
        }
    }

    switch (toolName) {
        case analyzeProjectTool.name:
            return await handleAnalyzeProject(args);

        case getProjectDataTool.name:
            return await handleGetProjectData(args);

        default:
            return { 
                success: false, 
                statusCode: 500, 
                error: `Error handling MCP's tool` 
            }
    }
}
