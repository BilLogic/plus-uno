import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Avatar, Breadcrumb, Button, Card, CompetencyTag, EmptyState, Frame, Heading, Illustration, Page, PageHeader, Section, Skeleton,
    Tabs, Toggle, VisuallyHidden,
} from '@/components';
import { useAnnounceLoaded } from '@/lib/useAnnounceLoaded';

import { focusStepTitle } from '../../shared/focusStepTitle.js';
import { useSendOnce } from '../../shared/useSendOnce.js';
import ClipCard from './ClipCard.jsx';
import ClipComments from './ClipComments.jsx';
import ClipsSidebar from './ClipsSidebar.jsx';
import ClipTranscript from './ClipTranscript.jsx';
import ClipVideo from './ClipVideo.jsx';
import { initialsOf, parseTime } from './clipTime.js';
import { CLIPS, COMPETENCIES, MALIK_REED } from './fixtures.js';
import useClipClock from './useClipClock.js';
import './Clip.scss';

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Common actions', 'Forms', 'Empty', 'Loading', 'Errors', 'Notifications', 'Navigation'];

const NEXT_LIMIT = 3;

/** What to watch next: others in the same competency, newest first; the newest of the library when it is the only one. */
const nextOf = (clip, clips, competency) => {
    const same = clips.filter((c) => c.competency === clip.competency);
    const isAlone = same.length < 2;
    const from = isAlone ? clips : same;
    return {
        title: isAlone ? 'More clips' : `Up next in ${competency.title}`,
        clips: from.filter((c) => c.id !== clip.id).slice(0, NEXT_LIMIT),
        count: from.length,
        competency: isAlone ? 'all' : competency.id,
    };
};

const ClipLoading = () => (
    <div className="plus-clip-columns" role="status" aria-busy="true">
        <VisuallyHidden>Loading clip…</VisuallyHidden>
        <div className="plus-clip-columns__clip">
            <div style={{ aspectRatio: '16 / 9' }}><Skeleton shape="rect" width="100%" height="100%" radius="card-radius-md" /></div>
            <Skeleton shape="text" width="60%" height="var(--height-125)" />
            <Skeleton shape="rect" width="45%" height="var(--control-md)" />
        </div>
        <div className="plus-clip-columns__words" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)' }}>
            {[90, 70, 80, 60].map((width) => <Skeleton key={width} shape="text" width={`${width}%`} height="var(--height-125)" />)}
        </div>
    </div>
);

/** One clip, once it is there: its clock starts with it, so another clip opens at its own start. */
const OpenClip = ({
    clip, clips, competency, isLiked = false, isSaved = false, videoStatus = 'ready', defaultTime = 0, defaultTab = 'transcript', commentDraft,
    onLike, onSave, onShare, onOpenLesson, onOpenClip, onSeeAll, onRetryVideo,
    onCommentDraftChange, onPostComment, onLikeComment, onDeleteComment,
}) => {
    const length = parseTime(clip.length);
    const clock = useClipClock({ length, defaultTime });
    const [tab, setTab] = useState(defaultTab);
    const sendOnce = useSendOnce();
    const next = nextOf(clip, clips, competency);
    const likes = clip.likes + (isLiked ? 1 : 0);

    return (
        <div className="plus-clip-columns">
            <div className="plus-clip-columns__clip">
                <ClipVideo
                    name={clip.title}
                    length={length}
                    clock={clock}
                    color={competency.color}
                    hasFailed={videoStatus === 'error'}
                    onRetry={onRetryVideo}
                />
                <div className="plus-clip-facts">
                    <CompetencyTag subject={competency.subject} text={competency.title} />
                    <Button appearance="link" spacing="compact" className="plus-clip-facts__lesson" iconBefore="book" text={clip.lesson} aria-label={`${clip.lesson}, open the lesson`} onClick={() => onOpenLesson?.(clip.lesson)} />
                    <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>{`${clip.by} · ${clip.level} · ${clip.date}`}</span>
                </div>
                <div className="plus-clip-actions">
                    <Toggle iconBefore="thumbs-up" text={`Like ${likes}`} aria-label={`Like ${likes}`} pressed={isLiked} onPressedChange={(on) => onLike?.(clip.id, on)} />
                    <Toggle iconBefore="bookmark" text="Save" pressed={isSaved} onPressedChange={(on) => onSave?.(clip.id, on)} />
                    <Button iconBefore="fa-brands fa-slack" text="Share to Slack" onClick={(event) => sendOnce(event, 'share', () => onShare?.(clip))} />
                </div>
                <div className="plus-clip-why">
                    <Avatar size={32} initials={initialsOf(clip.pickedBy)} />
                    <div className="plus-clip-why__words">
                        <Heading as="h2" size="sm">Why this works</Heading>
                        <p className="body-default">{clip.why}</p>
                        <p className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>{`Picked by ${clip.pickedBy}`}</p>
                    </div>
                </div>
            </div>
            <div className="plus-clip-columns__words">
                <Tabs value={tab} onValueChange={setTab} aria-label="About this clip">
                    <Tabs.Tab value="transcript">Transcript</Tabs.Tab>
                    <Tabs.Tab value="comments">Comments</Tabs.Tab>
                    <Tabs.Panel value="transcript">
                        <ClipTranscript transcript={clip.transcript} time={clock.time} onSeek={clock.seek} />
                    </Tabs.Panel>
                    <Tabs.Panel value="comments">
                        <ClipComments
                            comments={clip.comments}
                            time={clock.time}
                            draft={commentDraft}
                            onDraftChange={(draft) => onCommentDraftChange?.(clip.id, draft)}
                            onPost={(comment) => onPostComment?.(clip.id, comment)}
                            onSeek={clock.seek}
                            onLike={(comment, on) => onLikeComment?.(clip.id, comment, on)}
                            onDelete={(comment) => onDeleteComment?.(clip.id, comment)}
                        />
                    </Tabs.Panel>
                </Tabs>
            </div>
            {next.clips.length > 0 ? (
                <div className="plus-clip-columns__next">
                    <Section
                        title={next.title}
                        actions={next.count > next.clips.length ? (
                            <Button appearance="subtle" text={`See all ${next.count}`} onClick={() => onSeeAll?.(next.competency)} />
                        ) : null}
                    >
                        <div className="plus-clip-next">
                            {next.clips.map((c) => (
                                <ClipCard key={c.id} clip={c} competency={COMPETENCIES.find((one) => one.id === c.competency)} onOpen={onOpenClip} />
                            ))}
                        </div>
                    </Section>
                </div>
            ) : null}
        </div>
    );
};

/**
 * The body of the clip player (everything inside the Frame): the clip with its actions and why it works,
 * its transcript and comments beside it, and what to watch next.
 */
export const ClipPageBody = ({ clip, clips = CLIPS, status = 'ready', onBack, onRetry, ...open }) => {
    const root = useRef(null);
    const shownId = useRef(clip?.id);
    // A gone clip has no content: `ready` with none says so.
    const shown = status === 'ready' && !clip ? 'gone' : status;
    useAnnounceLoaded(shown, 'Clip loaded');

    // Another clip opened from Up next is a new page: it starts at its title.
    useEffect(() => {
        if (!clip || shownId.current === clip.id) return;
        shownId.current = clip.id;
        focusStepTitle(root.current);
    }, [clip]);

    const breadcrumbs = (
        <Breadcrumb items={[{ text: 'Clips', href: '#clips', onClick: (event) => { event.preventDefault(); onBack?.(); } }]} />
    );
    const back = <Button appearance={shown === 'gone' ? 'primary' : 'default'} text="Back to Clips" onClick={onBack} />;

    const body = () => {
        if (shown === 'loading') return <ClipLoading />;
        if (shown === 'error') {
            return (
                <div role="alert">
                    <EmptyState
                        image={<Illustration scene="couldnt-load" size={240} />}
                        header="This clip didn’t load"
                        description="Check your connection, then try again."
                        primaryAction={<Button appearance="primary" text="Try again" onClick={onRetry} />}
                        secondaryAction={back}
                    />
                </div>
            );
        }
        if (shown === 'gone') {
            return (
                <EmptyState
                    icon="circle-play"
                    header="This clip isn’t in the library anymore"
                    description="It may have been taken down at someone’s request."
                    primaryAction={back}
                />
            );
        }
        return <OpenClip key={clip.id} clip={clip} clips={clips} competency={COMPETENCIES.find((c) => c.id === clip.competency)} {...open} />;
    };

    return (
        <div ref={root}>
            <Page header={<PageHeader breadcrumbs={breadcrumbs} title={clip && shown === 'ready' ? clip.title : 'Clip'} />}>
                <div className="plus-clip-fit">{body()}</div>
            </Page>
        </div>
    );
};

const openPropTypes = {
    /** The tutor likes this clip: their like is counted on top of the clip's own `likes`. */
    isLiked: PropTypes.bool,
    /** The clip is under Saved in the library. */
    isSaved: PropTypes.bool,
    /** `ready`, or `error` when the page is there but its video would not play. */
    videoStatus: PropTypes.oneOf(['ready', 'error']),
    /** Where the video opens, in seconds. */
    defaultTime: PropTypes.number,
    /** The tab that opens. */
    defaultTab: PropTypes.oneOf(['transcript', 'comments']),
    /** A comment written and not posted, kept by the host so it outlives the page. */
    commentDraft: PropTypes.shape({ text: PropTypes.string, at: PropTypes.number }),
    /** Called with the clip's id and whether it is now liked. */
    onLike: PropTypes.func,
    /** Called with the clip's id and whether it is now saved. */
    onSave: PropTypes.func,
    /** Share to Slack, with the clip. */
    onShare: PropTypes.func,
    /** Called with the lesson's title. */
    onOpenLesson: PropTypes.func,
    /** Called with the id of a clip under Up next. */
    onOpenClip: PropTypes.func,
    /** Called with a competency id, or `all`, to see in the library. */
    onSeeAll: PropTypes.func,
    /** Try again, when the video would not play. */
    onRetryVideo: PropTypes.func,
    /** Called with the clip's id and the comment being written. */
    onCommentDraftChange: PropTypes.func,
    /** Called with the clip's id and `{ text, at }`. Return a promise. */
    onPostComment: PropTypes.func,
    /** Called with the clip's id, a comment and whether it is now liked. */
    onLikeComment: PropTypes.func,
    /** Called with the clip's id and the tutor's own comment. */
    onDeleteComment: PropTypes.func,
};

OpenClip.propTypes = {
    clip: PropTypes.object.isRequired,
    clips: PropTypes.arrayOf(PropTypes.object).isRequired,
    competency: PropTypes.object.isRequired,
    ...openPropTypes,
};

ClipPageBody.propTypes = {
    /** The clip and all it shows (`clipContentOf`). `null` when it is no longer in the library. */
    clip: PropTypes.object,
    /** Every clip in the library, newest first, for what is up next. */
    clips: PropTypes.arrayOf(PropTypes.object),
    /** The page: `ready`, `loading` or `error`. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Back to the library: the breadcrumb and Back to Clips. */
    onBack: PropTypes.func,
    /** Try again, when the clip did not load. */
    onRetry: PropTypes.func,
    ...openPropTypes,
};

/**
 * Training › Clips › a clip: watch it, read along, like, save or share it, comment at a moment,
 * and go on to the next one, in the Frame with the PLUS Sidebar.
 */
const ClipPage = ({ account = MALIK_REED, onInbox = () => {}, ...bodyProps }) => (
    <Frame sidebarDocked sidebar={<ClipsSidebar account={account} onInbox={onInbox} onSelect={() => bodyProps.onBack?.()} />}>
        <ClipPageBody {...bodyProps} />
    </Frame>
);

ClipPage.propTypes = {
    ...ClipPageBody.propTypes,
    /** The tutor in the Sidebar's account row. */
    account: PropTypes.shape({ id: PropTypes.string, name: PropTypes.string, role: PropTypes.string }),
    /** The account row's notifications bell. */
    onInbox: PropTypes.func,
};

export default ClipPage;
