import { useState, useEffect } from 'react';

export const useSignedUrls = (paths: string[]) => {
  const [urlMap, setUrlMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const pathsKey = JSON.stringify(paths);

  useEffect(() => {
    const fetchUrls = async () => {
      const currentPaths = JSON.parse(pathsKey) as string[];
      const pathsToFetch = currentPaths.filter((p) => p && !urlMap[p] && !p.startsWith('http'));
      if (pathsToFetch.length === 0) return;

      setLoading(true);
      try {
        const res = await fetch('/api/s3/signed-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ paths: pathsToFetch }),
        });

        if (res.ok) {
          const data = await res.json();
          if (data.urlMap) {
            setUrlMap((prev) => ({
              ...prev,
              ...data.urlMap,
            }));
          }
        }
      } catch (error) {
        console.error('Failed to resolve signed URLs:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUrls();
  }, [pathsKey, urlMap]);

  return { urlMap, loading };
};
