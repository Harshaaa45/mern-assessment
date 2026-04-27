// NOTE: Gemini AI API integration
// Replace the mock response with actual Gemini API call
// when GEMINI_API_KEY is available

// @route POST /api/recommendations
const getRecommendations = async (req, res) => {
  try {
    const { topics, skillLevel } = req.body;

    if (!topics || !skillLevel) {
      return res.status(400).json({ 
        message: 'Please provide topics and skillLevel' 
      });
    }

    // -------------------------------------------------
    // ACTUAL GEMINI API CALL WOULD GO HERE:
    // const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    // const model = genAI.getGenerativeModel({ model: "gemini-pro" });
    // const prompt = `Recommend courses for topics: ${topics} at ${skillLevel} level`;
    // const result = await model.generateContent(prompt);
    // const response = result.response.text();
    // -------------------------------------------------

    // Mock response simulating Gemini AI output
    const mockRecommendations = [
      {
        title: `${topics} for ${skillLevel}s`,
        description: `A comprehensive course covering ${topics} fundamentals`,
        instructor: 'John Doe',
        duration: '8 weeks',
        level: skillLevel,
        rating: 4.8
      },
      {
        title: `Advanced ${topics} Masterclass`,
        description: `Deep dive into ${topics} with hands-on projects`,
        instructor: 'Jane Smith',
        duration: '12 weeks',
        level: skillLevel,
        rating: 4.9
      },
      {
        title: `${topics} in Practice`,
        description: `Real world applications of ${topics}`,
        instructor: 'Bob Johnson',
        duration: '6 weeks',
        level: skillLevel,
        rating: 4.7
      }
    ];

    res.json({
      success: true,
      preferences: { topics, skillLevel },
      recommendations: mockRecommendations
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getRecommendations };