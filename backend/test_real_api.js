const axios = require('axios');
const xml2js = require('xml2js');

const parser = new xml2js.Parser({ explicitArray: true, mergeAttrs: true });

async function test() {
  try {
    const response = await axios.get('https://open.kci.go.kr/po/openapi/openApiSearch.kci?key=39587800&apiCode=articleSearch&displayCount=1&page=1&keyword=test');
    const result = await parser.parseStringPromise(response.data);
    
    const record = result.MetaData.outputData[0].record[0];
    const ai = record.articleInfo[0];
    
    console.log('=== TITLE-GROUP ===');
    console.log(JSON.stringify(ai['title-group'], null, 2));
    
    console.log('\n=== KEYWORDS ===');
    console.log(JSON.stringify(ai['keyword-group'], null, 2));
    
  } catch (err) {
    console.error('Error:', err.message);
  }
}

test();
