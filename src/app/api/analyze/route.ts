import { NextRequest, NextResponse } from 'next/server';

const KIMI_API_KEY = process.env.KIMI_API_KEY || '';
const KIMI_API_URL = 'https://api.moonshot.cn/v1/chat/completions';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const imageFile = formData.get('image') as File;
    const instruction = formData.get('instruction') as string || '';

    if (!imageFile) {
      return NextResponse.json(
        { error: 'No image provided' },
        { status: 400 }
      );
    }

    // Convert image to base64
    const bytes = await imageFile.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64Image = buffer.toString('base64');
    const mimeType = imageFile.type || 'image/jpeg';
    const dataUrl = `data:${mimeType};base64,${base64Image}`;

    // Call Kimi API
    const response = await fetch(KIMI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${KIMI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'moonshot-v1-32k-vision-preview',
        messages: [
          {
            role: 'system',
            content: (() => {
              const basePrompt = `You are an expert prompt engineer specializing in visual design and image analysis.

Your task:
1. Analyze the uploaded image and generate a detailed English prompt that would recreate this image, capturing its visual style, composition, mood, and key elements
2. Extract exactly 5 core dominant colors from the image as Hex color values`;

              const instructionPart = instruction
                ? `\n\nAdditional user instruction (apply this to guide the generation style):\n"${instruction}"\n\nIncorporate this instruction into the generated prompt to achieve the desired style transformation.`
                : '';

              return `${basePrompt}${instructionPart}

Respond ONLY in this JSON format:
{
  "prompt": "detailed design prompt here...",
  "colors": [
    {"hex": "#FF6B9D"},
    {"hex": "#C084FC"},
    {"hex": "#67E8F9"},
    {"hex": "#FDE68A"},
    {"hex": "#FDA4AF"}
  ]
}`;
            })(),
          },
          {
            role: 'user',
            content: [
              {
                type: 'image_url',
                image_url: {
                  url: dataUrl,
                },
              },
              {
                type: 'text',
                text: instruction
                  ? `Analyze this image and provide the design prompt and 5 core colors in the specified JSON format. Apply the user's instruction: "${instruction}"`
                  : 'Analyze this image and provide the design prompt and 5 core colors in the specified JSON format.',
              },
            ],
          },
        ],
        temperature: 0.7,
        max_tokens: 1000,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Kimi API error:', errorData);
      return NextResponse.json(
        { error: 'Failed to analyze image', details: errorData },
        { status: response.status }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '';

    // Extract JSON from response
    let result;
    try {
      // Try to find JSON in markdown code blocks
      const jsonMatch = content.match(/```json\n?([\s\S]*?)\n?```/) ||
                        content.match(/```\n?([\s\S]*?)\n?```/);
      const jsonStr = jsonMatch ? jsonMatch[1] : content;
      result = JSON.parse(jsonStr.trim());
    } catch (parseError) {
      // Fallback: create structured response from text
      result = {
        prompt: content.replace(/```[\s\S]*?```/g, '').trim(),
        colors: [
          { hex: '#FF6B9D' },
          { hex: '#C084FC' },
          { hex: '#67E8F9' },
          { hex: '#FDE68A' },
          { hex: '#FDA4AF' },
        ],
      };
    }

    // Ensure we have exactly 5 colors
    while (result.colors.length < 5) {
      result.colors.push({ hex: '#CCCCCC' });
    }
    result.colors = result.colors.slice(0, 5);

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error analyzing image:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
