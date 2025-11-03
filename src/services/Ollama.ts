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

    // Method to send user's queries to AI
    async queryOllama(
        query: string, 
        projectData: ProjectData, 
        onPartialResponse?: (chunk: string) => void
    ): Promise<any> {
        const prompt = this.buildQueryPrompt(query, projectData);

        const response = await fetch(`${this.baseUrl}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                model: this.model, 
                prompt, 
                stream: true 
            }),
        });

        if (!response.ok) {
            throw new Error(`Ollama API error: ${response.statusText}`);
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error('No stream from Ollama');

        const decoder = new TextDecoder();
        let fullText = '';

        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                const lines = chunk.split('\n').filter(line => line.trim());
                
                for (const line of lines) {
                    try {
                        const parsed = JSON.parse(line);
                        
                        if (parsed.response) {
                            fullText += parsed.response;
                            
                            if (onPartialResponse) {
                                onPartialResponse(parsed.response);
                            }
                        }
                    } catch (e) {
                        console.warn('Failed to parse Ollama chunk:', line);
                    }
                }
            }

            return { response: fullText, done: true };
        } catch (error) {
            throw new Error(`Stream processing error: ${error instanceof Error ? error.message : 'Unknown'}`);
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
                "summary": "...", // here goes the brief overview of project status
                "health": {
                    "overallStatus": "Good | Moderate | Poor",
                    "explanation": "..." // here goes the detailed explanation about the project health
                },
                "productivity": {
                    "averageProductivity": number or null,
                    "notes": "..." // here goes the explanation of team productivity based on team data
                },
                "issues": {
                    "overview": "...", // here goes the summary of issues
                    "bottlenecks": ["...", "..."], // here goes the array of bottlenecks on issues
                    "overdueCount": number
                },
                "risks": ["...", "..."], // here goes the array of identified risks
                "recommendations": ["...", "..."] // here goes the array of actionable recommendations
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

    // Helper to build prompt to query the AI Ollama model
    private buildQueryPrompt(userQuery: string, projectData: ProjectData): string {
    const { project, users, issues } = projectData;

    return `
        You are an **AI assistant specialized in software project management analytics**.
        You have access to REAL project data provided below.  
        Your goal is to **answer the USER QUERY accurately and concisely**, using only the provided data.

        ====================
        PROJECT INFORMATION
        ====================
        Name: ${project.name}
        Description: ${project.description}
        Status: ${project.status}
        Progress: ${project.progress}%
        Start Date: ${project.date_init}
        End Date: ${project.date_end}

        ====================
        TEAM MEMBERS (${users?.length || 0})
        ====================
        ${users && users.length > 0 
        ? users.map(u => `• ${u.username} — Role: ${u.role}, Productivity: ${u.productivity ?? 'Not available'}`).join('\n')
        : 'No team members available'}

        ====================
        ISSUES SUMMARY (${issues?.length || 0})
        ====================
        ${this.summarizeIssues(issues)}

        ====================
        USER QUERY
        ====================
        ${userQuery}

        ====================
        TASK
        ====================
        1. Answer the query **only using the provided project data**.  
        2. Do **not assume, imagine, or infer** missing information.  
        3. Be **concise and factual** — respond directly to the question.  
        4. Do **not include greetings, markdown, explanations, or bullet points**, unless directly relevant to the answer.  
        5. If the question cannot be answered with certainty, reply exactly with:  
        "It is difficult to answer this question with the available data."
        6. If the query requests analysis, insights, or recommendations, base them strictly on measurable data (status, progress, issues, productivity, etc.).
        7. Return only the **final textual answer**, no JSON or metadata.

        ====================
        OUTPUT FORMAT
        ====================
        Return only the final answer text, starting immediately with the response (no introduction and no JSON format).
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