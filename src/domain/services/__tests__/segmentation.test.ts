import { segmentSentences, segmentText } from '../segmentation';

describe('segmentSentences', () => {
  it('splits plain sentences', () => {
    expect(segmentSentences('The seed grows. The plant blooms. The garden thrives.')).toEqual([
      'The seed grows.',
      'The plant blooms.',
      'The garden thrives.',
    ]);
  });

  it('handles question and exclamation marks', () => {
    expect(segmentSentences('What is memory? It fades! Unless you water it.')).toEqual([
      'What is memory?',
      'It fades!',
      'Unless you water it.',
    ]);
  });

  it('does not split on abbreviations', () => {
    expect(segmentSentences('Dr. Smith studied recall. Mr. Jones agreed.')).toEqual([
      'Dr. Smith studied recall.',
      'Mr. Jones agreed.',
    ]);
  });

  it('does not split on e.g. and i.e.', () => {
    expect(segmentSentences('Some methods, e.g. retrieval practice, work well.')).toEqual([
      'Some methods, e.g. retrieval practice, work well.',
    ]);
  });

  it('does not split on decimals', () => {
    expect(segmentSentences('The score was 3.14 on average. Few noticed.')).toEqual([
      'The score was 3.14 on average.',
      'Few noticed.',
    ]);
  });

  it('does not split on single-capital initials', () => {
    expect(segmentSentences('J. Watson wrote it. The book endured.')).toEqual([
      'J. Watson wrote it.',
      'The book endured.',
    ]);
  });

  it('keeps an ellipsis with its sentence', () => {
    expect(segmentSentences('He paused... Then he spoke.')).toEqual([
      'He paused...',
      'Then he spoke.',
    ]);
  });

  it('pulls closing quotes into the sentence', () => {
    expect(segmentSentences('She said "it works." Then she left.')).toEqual([
      'She said "it works."',
      'Then she left.',
    ]);
  });

  it('keeps trailing text without terminal punctuation', () => {
    expect(segmentSentences('A complete sentence. And a fragment')).toEqual([
      'A complete sentence.',
      'And a fragment',
    ]);
  });

  it('returns empty array for empty input', () => {
    expect(segmentSentences('')).toEqual([]);
    expect(segmentSentences('   ')).toEqual([]);
  });
});

describe('segmentText', () => {
  it('splits paragraphs on blank lines and normalizes whitespace', () => {
    const text = 'First idea. Second idea.\n\nNew paragraph\nwith a wrapped line.';
    expect(segmentText(text)).toEqual([
      { sentences: ['First idea.', 'Second idea.'] },
      { sentences: ['New paragraph with a wrapped line.'] },
    ]);
  });

  it('drops empty paragraphs', () => {
    expect(segmentText('One.\n\n\n\nTwo.')).toEqual([
      { sentences: ['One.'] },
      { sentences: ['Two.'] },
    ]);
  });
});
