// Import necessary packages
const express = require('express');
const cors = require('cors');
require('dotenv').config(); // Loads the .env file

// Initialize the Express app
const app = express();
const PORT = 3000;

// Middleware setup
app.use(cors()); // Allows your frontend to communicate with this backend
app.use(express.json({ limit: '10mb' })); // Allows the server to understand JSON data, increased limit for large resumes

// --- The main API endpoint for analysis ---
app.post('/api/analyze', async (req, res) => {
    // Get the resume and JD text from the frontend's request
    const { resumeText, jdText } = req.body;

    if (!resumeText) {
        return res.status(400).json({ error: 'Resume text is required.' });
    }

    // --- This is the detailed prompt for the AI model ---
    const promptMessages = [{
        role: "system",
        content: `You are an expert ATS (Applicant Tracking System) and professional career coach. Your task is to analyze a resume, optionally compare it against a job description (JD), and return a detailed analysis in a strict JSON format. Your analysis should be critical and objective, based on modern hiring standards. The ATS score should be calculated based on keyword matching, formatting, presence of key sections, and quantifiable achievements. The JD match score should reflect how well the resume's skills and experience align with the JD's requirements.`
    }, {
        role: "user",
        content: `Please analyze the following resume and job description.

        [RESUME TEXT]:
        ---
        ${resumeText}
        ---

        [JOB DESCRIPTION TEXT]:
        ---
        ${jdText || "No job description provided."}
        ---

        Return your analysis ONLY as a single JSON object with the following structure:
        {
          "score": <A number from 0-100>,
          "strongPoints": ["Point 1", "Point 2"],
          "weakPoints": ["Point 1", "Point 2"],
          "improvements": ["Point 1", "Point 2"],
          "keywords": ["Keyword 1", "Keyword 2"],
          "matchAnalysis": {
            "matchScore": <A number from 0-100, or 0 if no JD>,
            "matchingSkills": ["Skill 1", "Skill 2"],
            "missingSkills": ["Skill 1", "Skill 2"],
            "recommendations": ["Recommendation 1"]
          }
        }`
    }];

    try {
        // --- Call the OpenRouter API ---
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                "model": "deepseek/deepseek-chat", // A reliable and free model
                "messages": promptMessages,
                "response_format": { "type": "json_object" } // Ensures the output is valid JSON
            })
        });

        if (!response.ok) {
            const errorBody = await response.text();
            console.error("OpenRouter API Error Response:", errorBody);
            throw new Error(`OpenRouter API error: ${response.statusText}`);
        }

        const analysisData = await response.json();
        
        // Log the raw AI response to the terminal for debugging
        console.log("AI Response:", JSON.stringify(analysisData, null, 2));

        // Send the AI's response back to the frontend
        res.json(analysisData);

    } catch (error) {
        console.error("Error calling OpenRouter:", error);
        res.status(500).json({ error: "Failed to get analysis from AI service." });
    }
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});