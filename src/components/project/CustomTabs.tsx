'use client';

import React from 'react';
import { Code2, AppWindow } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CustomTabsProps {
  activeTab: 'code-editor' | 'web-preview';
  onTabChange: (tab: 'code-editor' | 'web-preview') => void;
}

const CustomTabs: React.FC<CustomTabsProps> = ({ activeTab, onTabChange }) => {
  return (
    <div className="flex items-center">
      <div className="flex rounded-full border border-border px-1 py-0.5 relative bg-muted/10">
        <motion.button
          layout
          onClick={() => onTabChange('code-editor')}
          className={`relative px-4 py-2 text-sm font-medium flex items-center justify-center rounded-full cursor-pointer transition-colors duration-200 z-10 ${
            activeTab === 'code-editor'
              ? 'text-primary'
              : 'text-muted-foreground hover:text-foreground'
          }`}
          title="Code Editor"
        >
          <Code2 className="w-4 h-4" />
          <AnimatePresence initial={false}>
            {activeTab === 'code-editor' && (
              <motion.span
                initial={{ opacity: 0, width: 0, marginLeft: 0 }}
                animate={{ opacity: 1, width: 'auto', marginLeft: 6 }}
                exit={{ opacity: 0, width: 0, marginLeft: 0 }}
                transition={{ type: 'spring', duration: 0.35, bounce: 0 }}
                className="overflow-hidden whitespace-nowrap text-xs font-semibold"
              >
                Code
              </motion.span>
            )}
          </AnimatePresence>
          {activeTab === 'code-editor' && (
            <motion.div
              layoutId="active-tab-bg"
              className="absolute inset-0 bg-primary/10 border border-primary/20 rounded-full -z-10"
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            />
          )}
        </motion.button>

        <motion.button
          layout
          onClick={() => onTabChange('web-preview')}
          className={`relative px-4 py-2 text-sm font-medium flex items-center justify-center rounded-full cursor-pointer transition-colors duration-200 z-10 ${
            activeTab === 'web-preview'
              ? 'text-primary'
              : 'text-muted-foreground hover:text-foreground'
          }`}
          title="Web Preview"
        >
          <AppWindow className="w-4 h-4" />
          <AnimatePresence initial={false}>
            {activeTab === 'web-preview' && (
              <motion.span
                initial={{ opacity: 0, width: 0, marginLeft: 0 }}
                animate={{ opacity: 1, width: 'auto', marginLeft: 6 }}
                exit={{ opacity: 0, width: 0, marginLeft: 0 }}
                transition={{ type: 'spring', duration: 0.35, bounce: 0 }}
                className="overflow-hidden whitespace-nowrap text-xs font-semibold"
              >
                Preview
              </motion.span>
            )}
          </AnimatePresence>
          {activeTab === 'web-preview' && (
            <motion.div
              layoutId="active-tab-bg"
              className="absolute inset-0 bg-primary/10 border border-primary/20 rounded-full -z-10"
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            />
          )}
        </motion.button>
      </div>
    </div>
  );
};

export default CustomTabs;
