import type { CriticComment } from '../lib/criticmarkup';

interface CommentsSidebarProps {
  comments: CriticComment[];
  onNavigate: (commentId: string) => void;
}

export default function CommentsSidebar({ comments, onNavigate }: CommentsSidebarProps) {
  if (comments.length === 0) {
    return (
      <aside className="comments-sidebar">
        <div className="sidebar-header">Comments</div>
        <div className="sidebar-empty">No comments yet. Select text to add one.</div>
      </aside>
    );
  }

  return (
    <aside className="comments-sidebar">
      <div className="sidebar-header">Comments ({comments.length})</div>
      <div className="sidebar-list">
        {comments.map((c) => (
          <button
            key={c.id}
            className="sidebar-item"
            onClick={() => onNavigate(c.id)}
          >
            <span className="sidebar-item-highlight">
              {c.highlightedText.length > 50
                ? c.highlightedText.slice(0, 50) + '...'
                : c.highlightedText}
            </span>
            <span className="sidebar-item-comment">{c.comment}</span>
          </button>
        ))}
      </div>
    </aside>
  );
}
