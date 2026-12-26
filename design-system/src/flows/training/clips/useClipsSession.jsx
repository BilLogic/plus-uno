import React, { useCallback, useEffect, useRef, useState } from 'react';

import { Icon, useDrillStack } from '@/components';

import usePendingDecisions from '../../shared/usePendingDecisions.js';
import useSaves from '../../shared/useSaves.js';
import { clipContentOf } from './clipFixtures.js';
import { SUGGEST_ROW } from './ClipsPage.jsx';
import { CLIPS, MALIK_REED, SAVED_CLIP_IDS } from './fixtures.js';

const SLACK_HREF = 'https://slack.com/';
const NO_LIBRARY = { view: 'all', competency: 'all', search: '' };

/** The address of a clip, for Slack. */
export const clipLink = (id) => `${window.location.origin}/clips/${id}`;

const FAILED_TITLES = {
    save: { true: 'The clip didn’t save', false: 'The clip is still saved' },
    like: { true: 'Your like didn’t go through', false: 'Your like is still there' },
    comment: { true: 'Your like didn’t go through', false: 'Your like is still there' },
};

/**
 * What a tutor did in Clips, kept while they move between the library, a clip and a suggestion
 * (and, in the app, between areas): the library's view and filters, what they saved and liked,
 * their comments, a comment half written, and a suggestion half made.
 *
 * Save and like show at once. One that fails goes back to what it was and a Flag says so, with Try
 * again. Presses on one button go out in order, and only the newest counts. A deleted comment can
 * be taken back until its Flag leaves.
 */
const useClipsSession = ({
    clips = CLIPS, account = MALIK_REED, defaultSavedIds = SAVED_CLIP_IDS, onSave, onLike, onPostComment, onLikeComment, onDeleteComment,
    onSuggestSubmit, onSaveDraft, copyLink = (link) => navigator.clipboard.writeText(link),
} = {}) => {
    const controller = useDrillStack({ key: 'library' });
    const [library, setLibrary] = useState(NO_LIBRARY);
    const [clipId, setClipId] = useState(null);
    // What is known to be saved, by `kind:id`. A press on its way is read from `saves`.
    const [settled, setSettled] = useState(() => Object.fromEntries(defaultSavedIds.map((id) => [`save:${id}`, true])));
    const [posted, setPosted] = useState({});
    const [deleted, setDeleted] = useState([]);
    const [commentDrafts, setCommentDrafts] = useState({});
    const [suggestion, setSuggestion] = useState(null);
    const [shared, setShared] = useState(null);
    const postedCount = useRef(0);
    const saves = useSaves();

    const pending = usePendingDecisions({
        onCommit: ({ clip, comment }) => Promise.resolve(onDeleteComment?.(clip, comment)).catch((error) => {
            setDeleted((ids) => ids.filter((id) => id !== comment.id));
            pending.note({ title: 'Your comment didn’t delete', text: 'It is back on the clip.' });
            throw error;
        }),
        onUndo: ({ comment }) => setDeleted((ids) => ids.filter((id) => id !== comment.id)),
    });

    const isOn = (key) => (saves.entries[key]?.status === 'saving' ? saves.entries[key].on : Boolean(settled[key]));
    const toggle = (kind, id, on, send) => {
        const key = `${kind}:${id}`;
        const run = async () => {
            await send?.();
            setSettled((all) => ({ ...all, [key]: on }));
        };
        // A failure stays in `saves.entries`, and its Flag says so.
        saves.save(key, run, { kind, on }).then(() => true, () => false);
    };

    const openClip = useCallback((id) => {
        setShared(null);
        setClipId(id);
        if (controller.current?.key === 'clip') return;
        controller.drill({ key: 'clip' }, { fromElement: document.querySelector(`[data-clip="${CSS.escape(id)}"]`), originId: id });
    }, [controller]);
    const openSuggest = useCallback(() => {
        controller.drill({ key: 'suggest' }, { fromElement: document.querySelector(`[data-drill-row="${SUGGEST_ROW}"]`), originId: SUGGEST_ROW });
    }, [controller]);
    // From another area: at the top of Clips' stack, so Back lands on the library, whatever was open in it.
    const openFromOutside = (id) => {
        setLibrary(NO_LIBRARY);
        setClipId(id);
        if (controller.current?.key === 'clip') return;
        controller.climbTo(0);
        controller.drill({ key: 'clip' }, { originId: id });
    };
    // Out of a clip, what was said about its link leaves with it.
    const leaveClip = () => {
        setShared(null);
        controller.climb();
    };
    const seeAll = (competency) => {
        setLibrary({ view: 'all', competency, search: '' });
        leaveClip();
    };

    const commentsOf = (clip) => [...clip.comments, ...(posted[clip.id] ?? [])]
        .filter((comment) => !deleted.includes(comment.id))
        .map((comment) => {
            const isLiked = isOn(`comment:${comment.id}`);
            return { ...comment, isLiked, likes: comment.likes + (isLiked ? 1 : 0) };
        });
    const content = clipId ? clipContentOf(clipId, clips) : null;

    const share = async (clip) => {
        const link = clipLink(clip.id);
        try {
            await copyLink(link);
            setShared({ id: `shared-${clip.id}`, isCopied: true });
        } catch {
            setShared({ id: `not-shared-${clip.id}`, isCopied: false, link });
        }
    };

    const flags = [
        ...Object.entries(saves.entries).filter(([, entry]) => entry.status === 'failed' && !entry.dismissed).map(([key, entry]) => ({
            id: `failed-${key}`,
            icon: <Icon name="circle-exclamation" color="danger" />,
            title: FAILED_TITLES[entry.kind][entry.on],
            children: 'Check your connection, then try again.',
            actions: [{ text: 'Try again', onClick: () => saves.retry(key) }],
            autohide: false,
            onDismiss: () => saves.dismiss(key),
        })),
        ...(shared ? [{
            id: shared.id,
            icon: shared.isCopied ? <Icon name="circle-check" color="success" /> : undefined,
            title: shared.isCopied ? 'Link copied' : 'The link didn’t copy',
            children: shared.isCopied ? 'Paste it into a Slack channel or message.' : `Copy it from here: ${shared.link}`,
            actions: [{ text: 'Open Slack', href: SLACK_HREF, target: '_blank' }],
            autohide: shared.isCopied,
            onDismiss: () => setShared(null),
        }] : []),
        ...pending.waiting.map(({ id, news }) => (news ? {
            id, title: news.title, children: news.text, onDismiss: pending.commit,
        } : {
            id,
            icon: <Icon name="circle-check" color="success" />,
            title: 'Comment deleted',
            actions: [{ text: 'Undo', onClick: () => pending.undo(id) }],
            timer: true,
            onDismiss: pending.commit,
        })),
    ];

    const reset = () => {
        pending.waiting.forEach(({ id }) => pending.commit(id));
        controller.climbTo(0);
        setLibrary(NO_LIBRARY);
        setClipId(null);
        setSettled(Object.fromEntries(defaultSavedIds.map((id) => [`save:${id}`, true])));
        setPosted({});
        setDeleted([]);
        setCommentDrafts({});
        setSuggestion(null);
        setShared(null);
        saves.reset();
    };

    return {
        controller,
        flags,
        reset,
        openFromOutside,
        /** Clips at its library, whatever was open in it. */
        // At one competency when it is named, else as it was left.
        openLibrary: (competency) => {
            if (competency) setLibrary({ ...NO_LIBRARY, competency });
            controller.climbTo(0);
        },
        libraryProps: {
            clips,
            savedIds: clips.map((c) => c.id).filter((id) => isOn(`save:${id}`)),
            hasDraft: suggestion !== null,
            library: {
                ...library,
                onViewChange: (view) => setLibrary((all) => ({ ...all, view })),
                onCompetencyChange: (competency) => setLibrary((all) => ({ ...all, competency })),
                onSearchChange: (search) => setLibrary((all) => ({ ...all, search })),
            },
            onOpenClip: openClip,
            onSuggest: openSuggest,
        },
        clipProps: {
            clip: content && { ...content, comments: commentsOf(content) },
            clips,
            isLiked: isOn(`like:${clipId}`),
            isSaved: isOn(`save:${clipId}`),
            commentDraft: commentDrafts[clipId] ?? { text: '', at: null },
            onBack: leaveClip,
            onOpenClip: openClip,
            onSeeAll: seeAll,
            onShare: share,
            onLike: (id, on) => toggle('like', id, on, () => onLike?.(id, on)),
            onSave: (id, on) => toggle('save', id, on, () => onSave?.(id, on)),
            onLikeComment: (id, comment, on) => toggle('comment', comment.id, on, () => onLikeComment?.(id, comment, on)),
            onCommentDraftChange: (id, draft) => setCommentDrafts((all) => ({ ...all, [id]: draft })),
            onPostComment: async (id, comment) => {
                await onPostComment?.(id, comment);
                postedCount.current += 1;
                const own = { ...comment, id: `own-${postedCount.current}`, author: account.name, time: 'Just now', likes: 0, isOwn: true };
                setPosted((all) => ({ ...all, [id]: [...(all[id] ?? []), own] }));
            },
            onDeleteComment: (clip, comment) => {
                setDeleted((ids) => [...ids, comment.id]);
                pending.add({ clip, comment });
            },
        },
        suggestProps: {
            initialDraft: suggestion ?? undefined,
            initialScreen: suggestion?.screen ?? 'pick',
            onDraftChange: setSuggestion,
            onSaveDraft,
            onSubmit: async (sent) => {
                await onSuggestSubmit?.(sent);
                setSuggestion(null);
            },
            onLeave: controller.climb,
        },
    };
};

/**
 * Focus as the views change: into a clip or a suggestion it goes to the title. On the way out DrillStack puts it back on what
 * opened the view, or it goes to the title here when a filter hid that.
 */
export const useClipsFocus = ({ depth }, root) => {
    const lastDepth = useRef(depth);
    useEffect(() => {
        if (lastDepth.current === depth) return undefined;
        const isDeeper = depth > lastDepth.current;
        lastDepth.current = depth;
        let tries = 0;
        let frame;
        const move = () => {
            const isLost = !document.activeElement || document.activeElement === document.body;
            const title = [...(root.current?.querySelectorAll('h1') ?? [])].find((el) => !el.closest('[data-drill-list-exiting]'));
            if ((isDeeper || isLost) && title) {
                title.tabIndex = -1;
                title.focus({ preventScroll: true });
            }
        };
        // The way out ends when the record is gone, so what it leaves behind is only known then.
        const wait = () => {
            tries += 1;
            if (!isDeeper && tries < 60 && root.current?.querySelector('[data-drill-record]')) frame = requestAnimationFrame(wait);
            else move();
        };
        frame = requestAnimationFrame(wait);
        return () => cancelAnimationFrame(frame);
    }, [depth, root]);
};

export default useClipsSession;
