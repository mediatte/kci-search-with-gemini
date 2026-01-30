const axios = require('axios');
const xml2js = require('xml2js');

const parser = new xml2js.Parser({ explicitArray: true, mergeAttrs: true });

async function test() {
  try {
    const response = await axios.get('https://open.kci.go.kr/po/openapi/openApiSearch.kci?key=39587800&apiCode=articleSearch&displayCount=1&page=1&keyword=test');
    const parsedData = await parser.parseStringPromise(response.data);
    
    console.log('=== FULL PARSED DATA ===');
    console.log(JSON.stringify(parsedData, null, 2).substring(0, 2000));
    
  } catch (err) {
    console.error('Error:', err.message);
  }
}

test();
