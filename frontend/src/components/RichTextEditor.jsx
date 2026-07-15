import React, { useState, useRef } from 'react';

const RichTextEditor = ({ value, onChange, placeholder = 'Write your blog post content using Markdown...' }) => {
  const [activeTab, setActiveTab] = useState('write'); // 'write' or 'preview'
  const textareaRef = useRef(null);

  // Markdown Parser
  const parseMarkdown = (markdown) => {
    if (!markdown) return '';
    let html = markdown
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Code blocks (multiline)
    html = html.replace(/```([\s\S]*?)```/g, '<pre style="background:var(--bg-primary); border:1px solid var(--border-color); padding:1rem; border-radius:8px; overflow-x:auto; margin:1rem 0; font-family:monospace;"><code style="background:transparent; padding:0; border:none;">$1</code></pre>');

    // Headings
    html = html.replace(/^### (.*$)/gim, '<h3 style="margin-top:1.5rem; margin-bottom:0.75rem;">$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2 style="margin-top:1.75rem; margin-bottom:1rem; border-bottom:1px solid var(--border-color); padding-bottom:0.25rem;">$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1 style="margin-top:2rem; margin-bottom:1.25rem;">$1</h1>');

    // Bold & Italic
    html = html.replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>');
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

    // Inline code
    html = html.replace(/`([^`]+)`/g, '<code style="background:var(--bg-tertiary); padding:0.2rem 0.4rem; border-radius:4px; font-family:monospace; border:1px solid var(--border-color);">$1</code>');

    // Images
    html = html.replace(/!\[(.*?)\]\((.*?)\)/g, '<div style="margin:1.5rem 0; text-align:center;"><img src="$2" alt="$1" style="max-width:100%; border-radius:8px; box-shadow:var(--shadow-md);" /><p style="font-size:0.85rem; color:var(--text-muted); margin-top:0.5rem;">$1</p></div>');

    // Links
    html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" style="color:var(--accent-primary); text-decoration:underline;">$1</a>');

    // Bullet Lists
    html = html.replace(/^\s*-\s+(.*$)/gim, '<li style="margin-left:1.5rem; margin-bottom:0.25rem;">$1</li>');
    
    // Line breaks (preserving structure)
    html = html.split('\n').map(line => {
      if (line.trim().startsWith('<li') || line.trim().startsWith('<h') || line.trim().startsWith('<pre') || line.trim().startsWith('</pre') || line.trim().startsWith('<div') || line.trim().startsWith('</div')) {
        return line;
      }
      return line ? `${line}<br />` : '<div style="height:1rem;"></div>';
    }).join('\n');

    return html;
  };

  // Insert helper markdown formats at cursor position
  const insertMarkdown = (syntaxBefore, syntaxAfter = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selectedText = text.substring(start, end);
    const replacement = syntaxBefore + selectedText + syntaxAfter;

    const newValue = text.substring(0, start) + replacement + text.substring(end);
    onChange(newValue);

    // Refocus and place cursor
    setTimeout(() => {
      textarea.focus();
      const newCursorPos = start + syntaxBefore.length + selectedText.length + syntaxAfter.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 10);
  };

  return (
    <div className="editor-container">
      {/* Editor Tabs switcher */}
      <div className="editor-tabs">
        <button
          type="button"
          className={`editor-tab ${activeTab === 'write' ? 'active' : ''}`}
          onClick={() => setActiveTab('write')}
        >
          Write
        </button>
        <button
          type="button"
          className={`editor-tab ${activeTab === 'preview' ? 'active' : ''}`}
          onClick={() => setActiveTab('preview')}
        >
          Preview
        </button>
      </div>

      {/* Editor Toolbar (Only in Write mode) */}
      {activeTab === 'write' && (
        <div className="editor-toolbar">
          <button
            type="button"
            className="editor-toolbar-btn"
            title="Heading 1"
            onClick={() => insertMarkdown('# ', '\n')}
          >
            H1
          </button>
          <button
            type="button"
            className="editor-toolbar-btn"
            title="Heading 2"
            onClick={() => insertMarkdown('## ', '\n')}
          >
            H2
          </button>
          <button
            type="button"
            className="editor-toolbar-btn"
            title="Bold"
            onClick={() => insertMarkdown('**', '**')}
          >
            B
          </button>
          <button
            type="button"
            className="editor-toolbar-btn"
            title="Italic"
            onClick={() => insertMarkdown('*', '*')}
          >
            I
          </button>
          <div className="editor-toolbar-separator"></div>
          <button
            type="button"
            className="editor-toolbar-btn"
            title="Bullet List"
            onClick={() => insertMarkdown('- ', '\n')}
          >
            •
          </button>
          <button
            type="button"
            className="editor-toolbar-btn"
            title="Link"
            onClick={() => insertMarkdown('[', '](url)')}
          >
            🔗
          </button>
          <button
            type="button"
            className="editor-toolbar-btn"
            title="Image"
            onClick={() => insertMarkdown('![Image description](', ')')}
          >
            🖼️
          </button>
          <div className="editor-toolbar-separator"></div>
          <button
            type="button"
            className="editor-toolbar-btn"
            title="Inline Code"
            onClick={() => insertMarkdown('`', '`')}
          >
            &lt;/&gt;
          </button>
          <button
            type="button"
            className="editor-toolbar-btn"
            title="Code Block"
            onClick={() => insertMarkdown('```\n', '\n```')}
          >
            Code
          </button>
        </div>
      )}

      {/* Mode Render Switch */}
      {activeTab === 'write' ? (
        <textarea
          ref={textareaRef}
          className="editor-textarea"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required
        ></textarea>
      ) : (
        <div
          className="editor-preview blog-detail-content"
          dangerouslySetInnerHTML={{ __html: parseMarkdown(value) }}
        ></div>
      )}
    </div>
  );
};

export default RichTextEditor;
export { RichTextEditor };
