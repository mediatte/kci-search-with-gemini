const axios = require('axios');

const BASE_URL = 'http://localhost:2468';

async function testInfographicGeneration() {
  console.log('\n=== Testing Infographic Generation ===');
  try {
    const response = await axios.post(`${BASE_URL}/api/generate-infographic`, {
      abstract: 'This study explores the application of artificial intelligence in medical diagnosis. Using machine learning algorithms, we analyzed patient data to predict disease outcomes with 95% accuracy. The methodology involved training neural networks on a dataset of 10,000 patients. This research demonstrates the potential of AI to improve healthcare outcomes and reduce diagnostic errors.'
    });
    
    console.log('✅ Infographic generation successful!');
    console.log('Response:', response.data.infographic.substring(0, 200) + '...');
  } catch (error) {
    console.error('❌ Infographic generation failed:', error.response?.data || error.message);
  }
}

async function testImageGeneration() {
  console.log('\n=== Testing Image Generation ===');
  try {
    const response = await axios.post(`${BASE_URL}/api/generate-image`, {
      prompt: 'Create a picture of a nano banana dish in a fancy restaurant with a Gemini theme'
    });
    
    console.log('✅ Image generation successful!');
    console.log('Image data length:', response.data.image.length);
    console.log('Image starts with:', response.data.image.substring(0, 50) + '...');
    if (response.data.text) {
      console.log('Text response:', response.data.text);
    }
  } catch (error) {
    console.error('❌ Image generation failed:', error.response?.data || error.message);
  }
}

async function runTests() {
  console.log('Starting Gemini API tests...');
  console.log('Make sure the server is running on port 2468');
  
  await testInfographicGeneration();
  await testImageGeneration();
  
  console.log('\n=== All tests completed ===');
}

runTests();
