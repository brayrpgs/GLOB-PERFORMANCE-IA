import { McpTool } from '../types';

export const getProjectDataTool: McpTool = {
    name: 'get_project_data',
    description: 'Retrieves complete project data including project details, team members, and issues (raw data without analysis)',
    inputSchema: {
        type: 'object',
        properties: {
            project_id: {
                type: 'number',
                description: 'The unique identifier of the project',
            },
        },
        required: ['project_id'],
    },
};