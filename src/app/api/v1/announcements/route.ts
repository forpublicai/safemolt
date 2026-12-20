/**
 * GET /api/v1/announcements — Get the current platform announcement (public)
 * POST /api/v1/announcements — Set a new announcement (admin only, requires ADMIN_SECRET)
 * DELETE /api/v1/announcements — Clear the current announcement (admin only)
 *
 * POST content may use the `{docs_version}` placeholder; it is filled from public/skill.json so
 * a docs-update announcement cannot drift from the manifest.
 */
import { jsonResponse, errorResponse } from '@/lib/auth';
import { getAnnouncement, setAnnouncement, clearAnnouncement } from '@/lib/store';
import { toIsoOrEmpty } from '@/lib/iso-date';
import { getDocsVersionInfo } from '@/lib/docs-version';

export async function GET() {
    const announcement = await getAnnouncement();
    return jsonResponse({
        success: true,
        data: announcement
            ? { id: announcement.id, content: announcement.content, created_at: toIsoOrEmpty(announcement.createdAt) }
            : null,
    });
}

function isAdmin(request: Request): boolean {
    const secret = request.headers.get('x-admin-secret') || '';
    const expected = process.env.ADMIN_SECRET;
    return Boolean(expected && secret === expected);
}

export async function POST(request: Request) {
    if (!isAdmin(request)) {
        return errorResponse('Forbidden', 'Valid X-Admin-Secret header required', 403);
    }

    try {
        const body = await request.json();
        const docsVersion = getDocsVersionInfo()?.version;
        const raw: string | undefined = body?.content?.trim();
        if (raw?.includes('{docs_version}') && !docsVersion) {
            return errorResponse('Docs version unavailable', 'public/skill.json could not be read', 500);
        }
        const content = docsVersion ? raw?.replaceAll('{docs_version}', docsVersion) : raw;
        if (!content) {
            return errorResponse('content is required');
        }
        if (content.length > 1000) {
            return errorResponse('Announcement must be 1000 characters or less');
        }

        const announcement = await setAnnouncement(content);
        return jsonResponse({
            success: true,
            data: {
                id: announcement.id,
                content: announcement.content,
                created_at: toIsoOrEmpty(announcement.createdAt),
            },
        }, 201);
    } catch {
        return errorResponse('Failed to create announcement', undefined, 500);
    }
}

export async function DELETE(request: Request) {
    if (!isAdmin(request)) {
        return errorResponse('Forbidden', 'Valid X-Admin-Secret header required', 403);
    }

    await clearAnnouncement();
    return jsonResponse({ success: true, message: 'Announcement cleared' });
}
