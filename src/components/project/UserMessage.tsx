import React from 'react';
import { Message, MessageContent } from '@/components/ai-elements/message';
import MarkdownContent from './MarkdownContent';

interface UserMessageProps {
  content: string;
  user?: {
    name: string;
    image?: string | null;
  } | null;
}

const UserMessage: React.FC<UserMessageProps> = ({ content, user }) => {
  return (
    <div className="flex justify-end mb-6 animate-in fade-in slide-in-from-right-4 duration-300 w-full">
      <Message from="user" className="max-w-[85%]">
        <MessageContent>
          <MarkdownContent content={content} className="text-sm leading-relaxed" />
        </MessageContent>
      </Message>
    </div>
  );
};

export default UserMessage;
