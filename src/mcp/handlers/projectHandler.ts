import { McpRequest, McpResponse } from '../types';
import { handleAnalyzeProject, handleGetProjectData } from './toolHandler'; 
import { analyzeProjectTool, getProjectDataTool } from '../tools';

// Handles incoming MCP requests dynamically.
export async function handleMcpRequest(request: McpRequest): Promise<McpResponse> {
    const { method, params } = request;

    // Only support calls for tools (this is a handler to intercept requests and delegate to the tool handler what are we going to do)
    if (method !== 'tools/call') {
        throw new Error(`Unsupported method: ${method}`);
    }

    const toolName = params.arguments?.name;
    const args = params.arguments?.arguments;

    if (!toolName) {
        throw new Error('Tool name is required in MCP request.');
    }

    switch (toolName) {
        case analyzeProjectTool.name:
            return await handleAnalyzeProject(args);

        case getProjectDataTool.name:
            return await handleGetProjectData(args);

        default:
            throw new Error(`Unknown tool name: ${toolName}`);
    }
}
