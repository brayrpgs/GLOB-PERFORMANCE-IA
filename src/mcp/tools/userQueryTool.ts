import { McpTool } from '../types';

export const userQueryTool: McpTool = {
    name: 'user_query',
    description: 'Queries the Ollama model about the given project context.',
    inputSchema: {
        type: 'object',
        properties: {
            project_id: {
                type: 'number',
                description: 'The unique identifier of the project',
            },
            user_query: {
                type: 'string',
                description: 'The query coming from user',
            }
        },
        required: ['project_id', 'user_query'],
    },
};