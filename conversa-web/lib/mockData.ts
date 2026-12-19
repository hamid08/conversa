export const SUGGESTIONS = [
  { icon: 'pen-line', title: 'Write something', desc: 'Poems, stories, emails, or scripts', prompt: 'Write a short poem about the ocean.' },
  { icon: 'book-open', title: 'Explain a concept', desc: 'Break down complex topics', prompt: 'Explain how neural networks work in simple terms.' },
  { icon: 'code', title: 'Generate code', desc: 'Functions, classes, and snippets', prompt: 'Write a JavaScript function to reverse a string.' },
  { icon: 'bar-chart-3', title: 'Analyze an idea', desc: 'Pros, cons, and perspectives', prompt: 'Analyze the pros and cons of remote work.' },
] as const;

export const MODELS = ['Conversa Smart', 'Conversa Fast', 'Conversa Pro'] as const;