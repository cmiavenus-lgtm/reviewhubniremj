const Groq = require('groq-sdk');

let groqClient = null;

const getGroqClient = () => {
    if (!groqClient) {
        groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
    }
    return groqClient;
};

// Generate reviewer content with AI
exports.generateReviewerContent = async (topic, subject, grade_level, difficulty, content, card_count = 15) => {
    const prompt = `Create a comprehensive, detailed, and information-rich study reviewer for the following:

Topic: ${topic}
Subject: ${subject}
Grade Level: ${grade_level} student level — tailor vocabulary, complexity, and examples accordingly
Difficulty: ${difficulty}
Source Content: ${content || 'Generate from topic knowledge'}

📚 CONTENT REQUIREMENTS — KEEP IT CONCISE:

1. OVERVIEW: Write 3-5 sentences. Include:
   - What the topic is about
   - Why it's important
   - Real-world relevance

2. KEY CONCEPTS: Generate EXACTLY ${card_count} term-definition pairs. Each definition should be:
   - MAXIMUM 2 sentences, ideally 1 sentence
   - Under 35 words total
   - Simple, direct, and student-friendly
   - NO lengthy explanations — flashcards need short, memorable definitions

3. MAIN CONTENT: Create 2-3 subtopics. For each subtopic:
   - Write a brief explanation (2-3 sentences)
   - Add 3-5 bullet points with key insights
   - Keep it focused and concise

4. IMPORTANT REMINDERS: Provide 3-5 key takeaways:
   - Study tips specific to this topic
   - Common mistakes to avoid
   - Memory tricks or exam strategies

Return ONLY this JSON structure:
{
  "title": "...",
  "overview": "3-5 concise sentences about the topic, its importance, and real-world relevance",
  "key_concepts": [{ "term": "...", "definition": "One clear sentence definition" }],
  "main_content": [{ 
    "subtopic": "...", 
    "explanation": "2-3 sentences explaining this subtopic", 
    "bullet_points": ["3-5 key insights"] 
  }],
  "important_reminders": ["3-5 study tips, common mistakes, or exam strategies"]
}

Generate EXACTLY ${card_count} key_concepts.

⚠️ CRITICAL: Keep content CONCISE and FOCUSED. Students need clear, digestible information, not lengthy essays.

⚠️ JSON FORMATTING RULES:
- Use \\n for line breaks within strings (not actual newlines)
- Escape all double quotes inside strings as \\"
- Keep all content within proper JSON string format
- Do not include any text outside the JSON object
- NO practice questions needed - exam system generates those separately`;

    const completion = await getGroqClient().chat.completions.create({
        messages: [
            {
                role: 'system',
                content: `You are an expert Filipino teacher and comprehensive reviewer maker with 25+ years of experience.

🎯 YOUR MISSION: Create CONCISE, FOCUSED study reviewers that students can quickly review and understand.

📊 TAILOR CONTENT TO STUDENT LEVEL:
- Elementary (Grades 1–6): Very simple words, short sentences, basic concepts
- Junior High School (Grades 7–10): Straightforward language, relatable examples
- Senior High School (Grades 11–12): Academic language, deeper analysis
- College: Technical terminology, advanced concepts

✅ QUALITY STANDARDS:
- Keep explanations SHORT and CLEAR
- Use simple, direct language
- Focus on key information only
- Avoid unnecessary details

⚠️ CRITICAL RULES:
- Generate study reviewers in valid JSON only
- No markdown formatting
- No text outside the JSON object
- Follow the exact structure provided
- Keep content SHORT and CONCISE (this is the most important rule)
- IMPORTANT: Properly escape all special characters in JSON strings (newlines as \\n, quotes as \\", tabs as \\t)
- Keep all text on single lines within JSON strings - do not use actual line breaks`
            },
            { role: 'user', content: prompt }
        ],
        model: 'llama-3.3-70b-versatile',
        temperature: 0.7,
        max_tokens: 8192
    });

    const aiResponse = completion.choices[0].message.content.trim();
    
    let jsonString = aiResponse;
    if (jsonString.startsWith('```')) {
        jsonString = jsonString.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    }
    
    try {
        return JSON.parse(jsonString);
    } catch (parseError) {
        console.error('JSON Parse Error:', parseError.message);
        console.error('AI Response (first 1000 chars):', jsonString.substring(0, 1000));
        
        try {
            let cleanedJson = jsonString
                .replace(/[\x00-\x1F\x7F-\x9F]/g, '')
                .replace(/\n/g, '\\n')
                .replace(/\r/g, '\\r')
                .replace(/\t/g, '\\t');
            
            return JSON.parse(cleanedJson);
        } catch (secondError) {
            console.error('Second parse attempt failed:', secondError.message);
            console.error('Cleaned JSON (first 1000 chars):', cleanedJson.substring(0, 1000));
            throw new Error('AI generated invalid JSON. Please try again with a shorter topic or fewer flashcards.');
        }
    }
};

// Generate exam questions with AI
exports.generateExamQuestions = async (reviewerContent) => {
    // Build content summary for AI
    const contentSummary = `
Title: ${reviewerContent.title}

Overview: ${reviewerContent.overview}

Key Concepts:
${reviewerContent.key_concepts.map(c => `- ${c.term}: ${c.definition}`).join('\n')}

Main Content:
${reviewerContent.main_content.map(m => `${m.subtopic}: ${m.explanation}\n${m.bullet_points.join('\n')}`).join('\n\n')}

Important Reminders:
${reviewerContent.important_reminders.join('\n')}`;

    const prompt = `Based on the following study material, generate EXACTLY 22 exam questions with this distribution:

📝 QUESTION BREAKDOWN (Total: 22 questions, 30 points):
- 10 multiple choice questions (1 point each = 10 points)
- 5 true/false questions (1 point each = 5 points)
- 5 identification questions (1 point each = 5 points)
- 1 short answer question requiring 2-3 sentence response (5 points)
- 1 essay question requiring 3-5 sentence response (5 points)

Study Material:
${contentSummary}

⚠️ CRITICAL REQUIREMENTS:
- Multiple choice, true/false, and identification questions MUST be directly answerable from the study material
- Short answer and essay questions can be situational, application-based, or analytical
- For short answer and essay, provide DETAILED model answers for AI grading
- Model answers should demonstrate what a full-credit response looks like
- Questions should test understanding at different cognitive levels (recall, comprehension, application, analysis)

Return ONLY this JSON array with EXACTLY 22 questions:
[
  { "type": "multiple_choice", "question": "...", "choices": ["A. ...", "B. ...", "C. ...", "D. ..."], "answer": "A", "points": 1 },
  { "type": "true_or_false", "question": "...", "answer": "True", "points": 1 },
  { "type": "identification", "question": "...", "answer": "...", "points": 1 },
  { "type": "short_answer", "question": "...", "answer": "Detailed 2-3 sentence model answer showing full understanding", "points": 5 },
  { "type": "essay", "question": "...", "answer": "Comprehensive 3-5 sentence model answer with key points and analysis", "points": 5 }
]

✅ VALIDATION:
- Total questions: 22
- Total points: 30 (10 MC + 5 T/F + 5 ID + 5 SA + 5 Essay)
- Keep JSON properly formatted with no markdown or extra text`;

    const completion = await getGroqClient().chat.completions.create({
        messages: [
            {
                role: 'system',
                content: `You are an expert Filipino teacher with 25+ years of experience creating comprehensive, fair, and well-structured exam questions.

🎯 YOUR MISSION: Generate EXACTLY 22 exam questions that thoroughly test student understanding.

📊 REQUIRED QUESTION DISTRIBUTION:
- 10 Multiple Choice questions (1 point each)
- 5 True/False questions (1 point each)
- 5 Identification questions (1 point each)
- 1 Short Answer question (5 points) - requires 2-3 sentence response
- 1 Essay question (5 points) - requires 3-5 sentence response

Total: 22 questions = 30 points

✅ QUALITY STANDARDS:
- Multiple choice, true/false, and identification MUST be directly answerable from the study material
- Short answer and essay can be analytical, application-based, or situational
- Provide DETAILED model answers for short answer and essay (these are used for AI grading)
- Model answers should demonstrate what a full-credit response looks like
- Questions should test different cognitive levels (recall, comprehension, application, analysis)
- Ensure questions are clear, unambiguous, and fair

⚠️ CRITICAL RULES:
- Generate EXACTLY 22 questions, no more, no less
- Return only valid JSON array
- No markdown formatting
- No text outside the JSON array
- Follow the exact structure provided
- Keep JSON properly formatted with correct escaping`
            },
            { role: 'user', content: prompt }
        ],
        model: 'llama-3.3-70b-versatile',
        temperature: 0.7,
        max_tokens: 4096
    });

    const aiResponse = completion.choices[0].message.content.trim();
    
    let jsonString = aiResponse;
    if (jsonString.startsWith('```')) {
        jsonString = jsonString.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    }
    
    return JSON.parse(jsonString);
};

// Grade an answer with AI
exports.gradeAnswer = async (question, userAnswer, correctAnswer, maxPoints) => {
    const prompt = `You are an experienced teacher grading a student's answer.

Question: ${question}

Model Answer (Full Credit): ${correctAnswer}

Student's Answer: ${userAnswer}

Maximum Points: ${maxPoints}

Evaluate the student's answer and assign points from 0 to ${maxPoints} based on:
- Accuracy and correctness of information
- Completeness of the response
- Understanding of key concepts
- Clarity and coherence

Provide your response in this exact JSON format:
{
  "points": <number between 0 and ${maxPoints}>,
  "feedback": "Brief explanation of the grade"
}

Be fair but strict. Award full points only if the answer is comprehensive and accurate.`;

    const completion = await getGroqClient().chat.completions.create({
        messages: [
            {
                role: 'system',
                content: `You are an experienced teacher and expert grader with 25+ years of experience evaluating student responses.

🎯 YOUR MISSION: Grade student answers fairly, consistently, and constructively.

📊 GRADING CRITERIA:
- **Accuracy**: Is the information correct?
- **Completeness**: Does it address all parts of the question?
- **Understanding**: Does it show comprehension of key concepts?
- **Clarity**: Is it well-organized and coherent?

✅ GRADING STANDARDS:
- Award full points only for comprehensive, accurate answers
- Give partial credit for partially correct or incomplete answers
- Be fair but maintain academic rigor
- Provide constructive feedback explaining the grade

⚠️ CRITICAL RULES:
- Return only valid JSON in the exact format specified
- Points must be between 0 and the maximum allowed
- Feedback should be brief but helpful (1-2 sentences)
- No markdown, no text outside the JSON object`
            },
            { role: 'user', content: prompt }
        ],
        model: 'llama-3.3-70b-versatile',
        temperature: 0.3,
        max_tokens: 500
    });

    const aiResponse = completion.choices[0].message.content.trim();
    let jsonString = aiResponse;
    if (jsonString.startsWith('```')) {
        jsonString = jsonString.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    }
    
    return JSON.parse(jsonString);
};
