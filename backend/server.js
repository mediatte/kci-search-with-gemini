const express = require('express');
const axios = require('axios');
const xml2js = require('xml2js');
const cors = require('cors');
const path = require('path');
const { GoogleGenAI } = require('@google/genai');

const app = express();
const PORT = 2468;

const KCI_API_BASE_URL = 'https://open.kci.go.kr/po/openapi/openApiSearch.kci';

const genAI = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// XML Parser
const parser = new xml2js.Parser({ explicitArray: true, mergeAttrs: true });

// Helper function to parse XML response
async function parseXMLResponse(xmlData) {
  try {
    const result = await parser.parseStringPromise(xmlData);
    return result;
  } catch (error) {
    console.error('XML Parsing Error:', error);
    throw new Error('Failed to parse XML response');
  }
}

// Helper function to extract article data
function extractArticleData(record) {
  const article = {
    journalInfo: {},
    articleInfo: {},
    referenceInfo: []
  };

  // Extract journal information
  if (record.journalInfo) {
    let ji = record.journalInfo;
    if (Array.isArray(ji)) {
      ji = ji[0];
    }
    
    // Helper to extract first element from arrays (due to explicitArray: true)
    const getValue = (val) => Array.isArray(val) ? val[0] : val;
    
    article.journalInfo = {
      journalName: getValue(ji['journal-name']) || '',
      publisher: getValue(ji['publisher-name']) || '',
      issn: getValue(ji.issn) || '',
      pubYear: getValue(ji['pub-year']) || '',
      volume: getValue(ji.volume) || '',
      issue: getValue(ji.issue) || ''
    };
  }

  // Extract article information
  if (record.articleInfo) {
    let ai = record.articleInfo;
    if (Array.isArray(ai)) {
      ai = ai[0];
    }
    
    // Title - handle array of titles (take first one's CDATA text)
    let title = '';
    if (ai['title-group']) {
      let titleGroup = ai['title-group'];
      if (Array.isArray(titleGroup)) {
        titleGroup = titleGroup[0];
      }
      if (titleGroup && titleGroup['article-title']) {
        const titleData = titleGroup['article-title'];
        if (Array.isArray(titleData)) {
          title = titleData[0]._ || titleData[0] || '';
        } else {
          title = titleData._ || titleData || '';
        }
      }
    }
    
    // Authors - extract from author-group
    let authors = [];
    if (ai['author-group']) {
      let authorGroup = ai['author-group'];
      if (Array.isArray(authorGroup)) {
        authorGroup = authorGroup[0];
      }
      if (authorGroup && authorGroup.author) {
        if (Array.isArray(authorGroup.author)) {
          authors = authorGroup.author.map(a => a._ || '');
        } else {
          authors = [authorGroup.author._ || ''];
        }
      }
    }
    
    // Abstract - extract from abstract-group
    let abstract = '';
    if (ai['abstract-group']) {
      let abstractGroup = ai['abstract-group'];
      if (Array.isArray(abstractGroup)) {
        abstractGroup = abstractGroup[0];
      }
      if (abstractGroup && abstractGroup.abstract) {
        let abstractData = abstractGroup.abstract;
        if (Array.isArray(abstractData)) {
          abstractData = abstractData[0];
        }
        abstract = abstractData._ || '';
      }
    }
    
    // Keywords - handle array of keywords
    let keywords = [];
    if (ai['keyword-group']) {
      let keywordGroup = ai['keyword-group'];
      if (Array.isArray(keywordGroup)) {
        keywordGroup = keywordGroup[0];
      }
      if (keywordGroup && keywordGroup.keyword) {
        if (Array.isArray(keywordGroup.keyword)) {
          keywords = keywordGroup.keyword.map(k => {
            if (typeof k === 'string') return k;
            return k._ || '';
          });
        } else {
          const k = keywordGroup.keyword;
          keywords = [typeof k === 'string' ? k : (k._ || '')];
        }
      }
    }
    
    // DOI - handle array
    let doi = '';
    if (ai.doi) {
      let doiData = ai.doi;
      if (Array.isArray(doiData)) {
        doiData = doiData[0];
      }
      doi = doiData._ || doiData || '';
    }
    
    // Citation count - handle both number and object with CDATA
    let citationCount = 0;
    if (ai['citation-count']) {
      let cc = ai['citation-count'];
      if (Array.isArray(cc)) {
        cc = cc[0];
      }
      if (typeof cc === 'object' && cc._) {
        citationCount = parseInt(cc._) || 0;
      } else {
        citationCount = parseInt(cc) || 0;
      }
    }
    
    article.articleInfo = {
      title,
      authors,
      abstract,
      keywords,
      doi,
      citationCount
    };
  }

  // Extract reference information
  if (record.referenceInfo && record.referenceInfo.reference) {
    const refs = Array.isArray(record.referenceInfo.reference) 
      ? record.referenceInfo.reference 
      : [record.referenceInfo.reference];
    article.referenceInfo = refs.map(ref => ({
      citation: ref.citation || '',
      doi: ref.doi || ''
    }));
  }

  return article;
}

// API Routes

// Search articles
app.get('/api/search', async (req, res) => {
  try {
    const kciApiKey = req.headers['x-kci-api-key'] || process.env.KCI_API_KEY;
    
    if (!kciApiKey) {
      return res.status(400).json({
        success: false,
        error: 'KCI API key is required. Please set your API key in settings.'
      });
    }
    
    const {
      keyword = '',
      title = '',
      author = '',
      pubYear = '',
      displayCount = '10',
      page = '1'
    } = req.query;

    // Validate displayCount (1-100)
    const count = Math.min(Math.max(parseInt(displayCount) || 10, 1), 100);
    const pageNum = Math.max(parseInt(page) || 1, 1);

    // Build API URL
    const params = new URLSearchParams({
      key: kciApiKey,
      apiCode: 'articleSearch',
      displayCount: count.toString(),
      page: pageNum.toString()
    });

    if (keyword) params.append('keyword', keyword);
    if (title) params.append('title', title);
    if (author) params.append('author', author);
    if (pubYear) params.append('pubYear', pubYear);

    const apiUrl = `${KCI_API_BASE_URL}?${params.toString()}`;
    
    console.log('Fetching from KCI API:', apiUrl);

    // Make request to KCI API
    const response = await axios.get(apiUrl, {
      timeout: 10000,
      headers: {
        'Accept': 'application/xml'
      }
    });

    // Parse XML response
    const parsedData = await parseXMLResponse(response.data);
    
    // Extract metadata (handle explicitArray: true)
    const metadata = parsedData.MetaData || {};
    let outputData = metadata.outputData || {};
    if (Array.isArray(outputData)) {
      outputData = outputData[0];
    }
    
    let result = outputData.result || {};
    if (Array.isArray(result)) {
      result = result[0];
    }
    
    const records = outputData.record || [];

    // Process records
    const articles = Array.isArray(records) 
      ? records.map(extractArticleData) 
      : records ? [extractArticleData(records)] : [];

    // Send response
    res.json({
      success: true,
      total: parseInt(result.total) || 0,
      page: pageNum,
      displayCount: count,
      articles
    });

  } catch (error) {
    console.error('Search Error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to search articles',
      details: error.response?.data || null
    });
  }
});

// Get article details
app.get('/api/article/:id', async (req, res) => {
  try {
    const kciApiKey = req.headers['x-kci-api-key'] || process.env.KCI_API_KEY;
    
    if (!kciApiKey) {
      return res.status(400).json({
        success: false,
        error: 'KCI API key is required. Please set your API key in settings.'
      });
    }
    
    const { id } = req.params;

    const params = new URLSearchParams({
      key: kciApiKey,
      apiCode: 'articleDetail',
      id: id
    });

    const apiUrl = `${KCI_API_BASE_URL}?${params.toString()}`;
    
    console.log('Fetching article details:', apiUrl);

    const response = await axios.get(apiUrl, {
      timeout: 10000,
      headers: {
        'Accept': 'application/xml'
      }
    });

    const parsedData = await parseXMLResponse(response.data);
    const metadata = parsedData.MetaData || {};
    let outputData = metadata.outputData || {};
    if (Array.isArray(outputData)) {
      outputData = outputData[0];
    }
    
    let record = outputData.record || {};
    if (Array.isArray(record)) {
      record = record[0];
    }

    const article = extractArticleData(record);

    res.json({
      success: true,
      article
    });

  } catch (error) {
    console.error('Article Detail Error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch article details'
    });
  }
});

app.post('/api/generate-infographic', async (req, res) => {
  try {
    const { abstract } = req.body;
    const userApiKey = req.headers['x-api-key'];
    
    let apiClient = genAI;
    
    if (userApiKey) {
      apiClient = new GoogleGenAI({ apiKey: userApiKey });
    } else if (!genAI) {
      return res.status(503).json({
        success: false,
        error: 'Gemini API key is required. Please set your API key in settings.'
      });
    }

    if (!abstract || typeof abstract !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Abstract text is required'
      });
    }

    const infographicPrompt = `Create a professional academic infographic image that visually summarizes the following research abstract. 

Design Requirements:
- Modern, clean layout with clear visual hierarchy
- Professional academic style
- Use icons and visual elements to represent key concepts
- Include sections for: Main Topic, Key Findings, Methodology, and Significance
- Color scheme: Professional academic colors (blues, greens, or warm tones)
- Layout: Vertical orientation suitable for display
- Make the information easy to understand at a glance

Research Abstract:
${abstract}

Generate a complete infographic image that makes this research accessible and visually engaging.`;

    const response = await apiClient.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: infographicPrompt
    });

    const parts = response.candidates[0].content.parts;
    let imageBase64 = null;
    let textResponse = null;

    for (const part of parts) {
      if (part.inlineData) {
        imageBase64 = part.inlineData.data;
      } else if (part.text) {
        textResponse = part.text;
      }
    }

    if (!imageBase64) {
      return res.status(500).json({
        success: false,
        error: 'No image generated in response'
      });
    }

    res.json({
      success: true,
      image: `data:image/png;base64,${imageBase64}`,
      text: textResponse
    });

  } catch (error) {
    console.error('Infographic Generation Error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to generate infographic'
    });
  }
});

app.post('/api/generate-image', async (req, res) => {
  try {
    const { prompt } = req.body;
    const userApiKey = req.headers['x-api-key'];
    
    let apiClient = genAI;
    
    if (userApiKey) {
      apiClient = new GoogleGenAI({ apiKey: userApiKey });
    } else if (!genAI) {
      return res.status(503).json({
        success: false,
        error: 'Gemini API key is required. Please set your API key in settings.'
      });
    }

    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Image prompt is required'
      });
    }

    const response = await apiClient.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: prompt
    });

    const parts = response.candidates[0].content.parts;
    let imageBase64 = null;
    let textResponse = null;

    for (const part of parts) {
      if (part.inlineData) {
        imageBase64 = part.inlineData.data;
      } else if (part.text) {
        textResponse = part.text;
      }
    }

    if (!imageBase64) {
      return res.status(500).json({
        success: false,
        error: 'No image generated in response'
      });
    }

    res.json({
      success: true,
      image: `data:image/png;base64,${imageBase64}`,
      text: textResponse
    });

  } catch (error) {
    console.error('Image Generation Error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to generate image'
    });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`KCI Search Engine server running on http://localhost:${PORT}`);
  console.log(`Gemini API: ${genAI ? 'Configured' : 'Not configured (set GEMINI_API_KEY env variable)'}`);
  console.log(`KCI API: ${process.env.KCI_API_KEY ? 'Configured' : 'Not configured (users must set in settings)'}`);
});
