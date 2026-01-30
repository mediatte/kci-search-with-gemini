const xml2js = require('xml2js');

// Test with explicitArray: true
const parser = new xml2js.Parser({ explicitArray: true, mergeAttrs: true });

const testXML = `<?xml version="1.0" encoding="UTF-8"?>
<MetaData>
  <outputData>
    <record>
      <journalInfo>
        <journal-name>Test Journal</journal-name>
        <pub-year>2025</pub-year>
      </journalInfo>
      <articleInfo>
        <title-group>
          <article-title lang="original">Korean Title</article-title>
          <article-title lang="english">English Title</article-title>
        </title-group>
        <author-group>
          <author>
            <name>Author One</name>
          </author>
          <author>
            <name>Author Two</name>
          </author>
        </author-group>
        <abstract>This is an abstract</abstract>
        <keyword-group>
          <keyword>keyword1</keyword>
          <keyword>keyword2</keyword>
        </keyword-group>
        <doi>10.1234/test</doi>
        <citation-count>5</citation-count>
      </articleInfo>
    </record>
  </outputData>
</MetaData>`;

parser.parseStringPromise(testXML).then(result => {
  const record = result.MetaData.outputData[0].record[0];
  const ai = record.articleInfo[0];
  
  console.log('=== EXTRACTION TEST ===');
  
  // Test title extraction
  let title = '';
  if (ai['title-group'] && Array.isArray(ai['title-group'])) {
    const titleGroup = ai['title-group'][0];
    if (titleGroup['article-title']) {
      const titleData = titleGroup['article-title'];
      if (Array.isArray(titleData)) {
        title = titleData[0]._ || titleData[0] || '';
      } else {
        title = titleData._ || titleData || '';
      }
    }
  }
  console.log('Title:', title);
  
  // Test authors extraction
  let authors = [];
  if (ai['author-group']) {
    let authorGroup = ai['author-group'];
    if (Array.isArray(authorGroup)) {
      authorGroup = authorGroup[0];
    }
    if (authorGroup && authorGroup.author) {
      if (Array.isArray(authorGroup.author)) {
        authors = authorGroup.author.map(a => {
          if (a.name) {
            return Array.isArray(a.name) ? a.name[0] : a.name;
          }
          return '';
        });
      } else {
        const name = authorGroup.author.name;
        authors = [Array.isArray(name) ? name[0] : name || ''];
      }
    }
  }
  console.log('Authors:', authors);
  
  // Test keywords extraction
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
  console.log('Keywords:', keywords);
  
  // Test abstract extraction
  let abstract = '';
  if (ai.abstract) {
    let abstractData = ai.abstract;
    if (Array.isArray(abstractData)) {
      abstractData = abstractData[0];
    }
    if (typeof abstractData === 'string') {
      abstract = abstractData;
    } else if (abstractData && abstractData._) {
      abstract = abstractData._;
    }
  }
  console.log('Abstract:', abstract);
  
}).catch(err => console.error('Error:', err));
