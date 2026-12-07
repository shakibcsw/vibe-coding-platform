import { getSignedDownloadUrl } from '@/lib/s3';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { paths } = await req.json();

    if (!paths || !Array.isArray(paths)) {
      return NextResponse.json({ error: 'Paths list is required' }, { status: 400 });
    }

    const urlMap: Record<string, string> = {};
    const resolved = await Promise.all(
      paths.map(async (path: string) => {
        try {
          if (path.startsWith('http')) {
            urlMap[path] = path;
            return path;
          }
          const url = await getSignedDownloadUrl(path);
          urlMap[path] = url;
          return url;
        } catch (error) {
          console.error(`[API] Resolve Error for path: ${path}`, error);
          return null;
        }
      }),
    );

    return NextResponse.json({
      urls: resolved.filter((url) => url !== null) as string[],
      urlMap,
    });
  } catch (error: any) {
    console.error('[API] Storage Resolve Paths Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
