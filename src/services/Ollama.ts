import { Issue, ProjectData } from "../schemas/projectData";

// Model of what we're gonna ask AI to return
export interface ProjectAnalysis {
    summary: string;
    health: {
        overallStatus: 'Good' | 'Moderate' | 'Poor';
        explanation: string;
    };
    productivity: {
        averageProductivity: number | null;
        notes: string;
    };
    issues: {
        overview: string;
        bottlenecks: string[];
        overdueCount: number;
    };
    risks: string[];
    recommendations: string[];
}

export class OllamaService {
    private baseUrl: string;
    private model: string;

    // Main config for this service
    constructor(
        baseUrl: string = process.env.OLLAMA_SERVICE_URL || 'http://ollama:11434',
        model: string = process.env.OLLAMA_SERVICE_MODEL || 'llama3.2:3b'
    ) {
        this.baseUrl = baseUrl;
        this.model = model;
        console.log(`Initialized OllamaService with model: ${this.model}`);
    }

    // The method to analyze project
    async analyzeProject(projectData: ProjectData): Promise<ProjectAnalysis> {
        const prompt = this.buildAnalysisPrompt(projectData);

        try {
            const response = await fetch(`${this.baseUrl}/api/generate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    model: this.model,
                    prompt: prompt,
                    stream: false,
                }),
            });

            // AI (Ollama LLM) couldn't answer the request
            if (!response.ok) {
                throw new Error(`Ollama API error: ${response.statusText}`);
            }

            const data: any = await response.json();
            const text = data.response.trim();

            try {
                const parsed: ProjectAnalysis = JSON.parse(text);
                return parsed;
            } catch (e) {
                console.warn('JSON parse failed, raw response:', text);
                throw new Error('Invalid JSON structure returned by AI');
            }

        } catch (error) {
            console.error('OllamaService error:', error);
            throw new Error('Failed to get AI analysis');
        }
    }

    // Helper for prompting a good request to AI
    private buildAnalysisPrompt(projectData: ProjectData): string {
        const { project, users, issues } = projectData;

        return `
            You are a project management expert AI. Your task is to analyze real project data and provide a structured JSON response.

            CRITICAL INSTRUCTIONS:
            - Analyze ONLY the project data provided below
            - Return a JSON object with NO additional text, explanations, or markdown
            - Do NOT copy or use the example JSON - it is only for format reference
            - Every field must be based on the actual data provided, not generic values
            - Be specific and factual about the project's actual state

            ===== JSON RESPONSE FORMAT (EXAMPLE STRUCTURE ONLY) =====
            {
                "summary": "brief overview of project status",
                "health": {
                    "overallStatus": "Good | Moderate | Poor",
                    "explanation": "detailed explanation"
                },
                "productivity": {
                    "averageProductivity": number or null,
                    "notes": "explanation based on team data"
                },
                "issues": {
                    "overview": "summary of issues",
                    "bottlenecks": ["list", "of", "bottlenecks"],
                    "overdueCount": number
                },
                "risks": ["identified", "risks"],
                "recommendations": ["actionable", "recommendations"]
            }
            ===== END FORMAT EXAMPLE =====

            Now analyze this ACTUAL PROJECT DATA:

            ---PROJECT INFORMATION---
            Name: ${project.name}
            Description: ${project.description}
            Status: ${project.status}
            Progress: ${project.progress}%
            Start Date: ${project.date_init}
            End Date: ${project.date_end}

            ---TEAM MEMBERS (${users?.length || 0} total)---
            ${users && users.length > 0 
                ? users.map(u => `${u.username} | Role: ${u.role} | Productivity Score: ${u.productivity || 'Not available'}`).join('\n')
                : 'No team members available'}

            ---ISSUES SUMMARY (${issues?.length || 0} total)---
            ${this.summarizeIssues(issues)}

            ---TASK---
            Based on ONLY the data above:
            1. Assess the project's current health status
            2. Calculate actual productivity metrics from team data
            3. Identify real bottlenecks from the issues list
            4. Provide specific risks based on actual project data
            5. Give recommendations tailored to this project

            Return ONLY the JSON object. Start with { and end with }
        `;
    }

    // Helper to summarize issues based on project data, categorizing them for example
    private summarizeIssues(issues: Issue[]): string {
        if (!issues || issues.length === 0) return 'No issues found';

        const byStatus = issues.reduce((acc: Record<string, number>, issue: Issue) => {
            acc[issue.status_issue] = (acc[issue.status_issue] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        const overdue = issues.filter((i: Issue) =>
            i.due_date && new Date(i.due_date) < new Date() && i.status_issue !== 'Done'
        ).length;

        const issuesWithStoryPoints = issues.filter(i => i.story_points);
        const avgStoryPoints = issuesWithStoryPoints.length > 0
            ? issuesWithStoryPoints.reduce((sum, i) => sum + i.story_points, 0) / issuesWithStoryPoints.length
            : 'N/A';

        return `
            Status Distribution: ${Object.entries(byStatus).map(([status, count]) => `${status}: ${count}`).join(', ')}
            Overdue Issues: ${overdue}
            Average Story Points: ${avgStoryPoints}
        `;
    }

    // Just to check it's running and all okay
    async healthCheck(): Promise<boolean> {
        try {
            const response = await fetch(`${this.baseUrl}/api/tags`);
            return response.ok;
        } catch {
            return false;
        }
    }
    
}