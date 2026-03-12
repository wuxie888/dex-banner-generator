import { NextResponse } from 'next/server';
import axios from 'axios';
import { GoogleGenAI } from '@google/genai';
import { Jimp } from 'jimp';

interface DexScreenerTokenData {
    name: string;
    symbol: string;
    description?: string;
}

export async function POST(req: Request) {
    try {
        const { contractAddress, logoPath, userApiKey, userApiBase } = await req.json();

        if (!contractAddress || typeof contractAddress !== 'string') {
            return NextResponse.json({ error: 'Contract address is required.' }, { status: 400 });
        }

        if (!userApiKey || typeof userApiKey !== 'string' || userApiKey.trim() === '') {
            return NextResponse.json({ error: 'Missing Generation Engine Config (API Key). Please configure it in settings.' }, { status: 401 });
        }

        // 1. Fetch Token Data
        let tokenData: DexScreenerTokenData = { name: 'Token', symbol: 'TKN' };
        try {
            const response = await axios.get(`https://api.dexscreener.com/latest/dex/tokens/${contractAddress}`);
            const pairs = response.data?.pairs;

            if (pairs && pairs.length > 0) {
                tokenData = {
                    name: pairs[0].baseToken.name,
                    symbol: pairs[0].baseToken.symbol,
                    description: pairs[0].info?.description || '', // DexScreener might not always supply this directly
                };
            } else {
                return NextResponse.json({ error: 'Token not found on DexScreener.' }, { status: 404 });
            }
        } catch (err) {
            console.error('DexScreener API Error:', err);
            return NextResponse.json({ error: 'Error fetching token data.' }, { status: 500 });
        }

        // 2. Optional: Analyze Logo using Gemini 2.5 Flash (Vision)
        let aestheticDirective = 'The aesthetic should merge futuristic cyber-tech with high-end financial marketing style.';
        
        // Use the CLIENT-PROVIDED API key and Custom Base URL limit
        const aiOpts: any = { apiKey: userApiKey };
        if (userApiBase && typeof userApiBase === 'string' && userApiBase.trim() !== '') {
            aiOpts.httpOptions = { baseUrl: userApiBase.trim() };
        }
        
        const ai = new GoogleGenAI(aiOpts);

        if (logoPath) {
            try {
                // Ensure base64 prefix is stripped for the SDK if needed, but SDK usually handles inlineData well
                const base64Data = logoPath.replace(/^data:image\/(png|jpeg|webp|jpg);base64,/, '');
                const mimeTypeMatch = logoPath.match(/^data:(image\/[^;]+);base64,/);
                const mimeType = mimeTypeMatch ? mimeTypeMatch[1] : 'image/png';

                const visionResponse = await ai.models.generateContent({
                    model: 'gemini-2.5-flash',
                    contents: [
                        {
                            role: 'user',
                            parts: [
                                { text: "Analyze this image (a brand mascot or logo). Decribe its subject matter, core colors, aesthetic style, and visual character in 2 sentences. This will be used as a style guide to generate a matching background banner." },
                                { inlineData: { data: base64Data, mimeType: mimeType } }
                            ]
                        }
                    ]
                });
                
                if (visionResponse.text) {
                    aestheticDirective = `The color palette, subject matter, and overall styling must be EXACTLY themed around the following aesthetic directive extracted from the project's mascot/logo: "${visionResponse.text.trim()}" DO NOT use a generic cyber-tech aesthetic, completely adopt the aesthetic of the directive.`;
                }
            } catch (err) {
                console.error("Gemini Vision Analysis Error:", err);
            }
        }

        // 3. Generate Prompt for Imagen 4
        const narrativeKeywords = tokenData.description
            ? `The narrative is inspired by: "${tokenData.description}". `
            : `This is a trending new crypto token. `;

        const prompt = `A cinematic 16:9 landscape image designed to be cropped into a 3:1 ultra-wide Twitter header (1500x500) for a crypto project. 

    ${narrativeKeywords} 
    ${aestheticDirective}
    
    CRITICAL LAYOUT CONSTRAINT: You MUST place the visual centerpiece—the bold typography reading EXACTLY String: "${tokenData.symbol}" in glowing, eye-catching letters, and the smaller text "${tokenData.name}" below it—strictly in the absolute dead center of the image, both horizontally and vertically. 
    MULTILINGUAL TYPOGRAPHY: If the text contains Chinese/Asian characters (like "${tokenData.name}"), you MUST accurately trace and render those exact Chinese characters. Do not hallucinate or invent alien symbols!
    You MUST leave significant empty negative space (background only) at the top 30% and bottom 30% of the canvas. Do not put any important text, logos, or details near the top or bottom edges, as they will be cropped out. The vertical middle must contain everything.`;

        // 4. Generate Image using Google GenAI (Imagen 4)
        let imageBytes: string;

        try {
            const gResponse = await ai.models.generateImages({
                model: 'imagen-4.0-ultra-generate-001',
                prompt: prompt,
                config: {
                    numberOfImages: 1,
                    outputMimeType: 'image/png',
                    aspectRatio: '16:9',
                },
            });

            const returnedBytes = gResponse.generatedImages?.[0]?.image?.imageBytes;
            if (!returnedBytes) throw new Error("No image data returned from GenAI.");
            imageBytes = returnedBytes;
        } catch (err: any) {
            console.error('Image Generation Error:', err);
            return NextResponse.json({ error: 'Failed to generate image from Google API.' }, { status: 500 });
        }

        // 5. Post-Process (3:1 Cropping) using Jimp
        try {
            const imageBuffer = Buffer.from(imageBytes, 'base64');
            const image = await Jimp.read(imageBuffer);

            const finalWidth = 1500;
            const finalHeight = 500;

            // Ensure center crop mathematically fits 3:1
            image.cover({ w: finalWidth, h: finalHeight });

            const finalBuffer = await image.getBuffer('image/png');
            const base64Final = finalBuffer.toString('base64');

            return NextResponse.json({ success: true, image: base64Final });
        } catch (err) {
            console.error('Image Processing Error:', err);
            return NextResponse.json({ error: 'Failed to crop image properly.' }, { status: 500 });
        }

    } catch (err: any) {
        return NextResponse.json({ error: 'Server fault' }, { status: 500 });
    }
}
