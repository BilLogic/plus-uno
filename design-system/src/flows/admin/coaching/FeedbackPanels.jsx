import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    AiIcon,
    Button,
    Card,
    Checkbox,
    Heading,
    HeadingContextProvider,
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelFooter,
    PanelHeader,
    RadioGroup,
    SectionMessage,
    StatusTag,
    TextArea,
    useBlockedSubmit,
} from '@/components';
import { isSecondHalf } from '@/lib/onePress';

import { dateLabel, dateOf } from '../../toolkit/sessions/slotDates.js';
import { column, PanelSteps, row, subtle } from '../sessions/panelPieces.jsx';
import { IMPROVEMENT, KINDS, RECOGNITION } from './feedbackFixtures.js';
import { formatAt } from './reviewModel.js';
import { ACCEPTED, SKIPPED, TO_CHECK } from './useFeedback.jsx';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const firstNameOf = (name) => name.split(' ')[0];
const kindOf = (value) => KINDS.find((kind) => kind.value === value);

/** "Wed, Nov 18, with Theo, at 4:12". */
export const momentWords = ({ day, with: withWhom, at }) => `${dateLabel(dateOf(day))}, with ${withWhom}, at ${formatAt(at)}`;

const TAGS = {
    [ACCEPTED]: { text: 'Accepted', appearance: 'success' },
    [SKIPPED]: { text: 'Skipped', appearance: 'neutral' },
};

const FOOTER = { ...row, flexWrap: 'wrap', justifyContent: 'space-between', inlineSize: '100%' };

/**
 * One suggestion, for every tutor it fits: its words, which can be edited for
 * all of them, and each tutor's own moment. A tutor left unticked doesn't get
 * it.
 */
export const SuggestionPanel = ({ suggestion, leftOut, onEdit, onLeftOut, onDecide, onPrevious, onNext, onClose }) => {
    const formRef = useRef(null);
    const { showFirstField } = useBlockedSubmit(formRef);
    const [isAsked, setIsAsked] = useState(false);
    useEffect(() => setIsAsked(false), [suggestion.id]);
    const waiting = suggestion.items.filter((item) => item.status === TO_CHECK);
    const gets = waiting.filter((item) => !leftOut.includes(item.tutor));
    const isOpen = waiting.length > 0;
    const isBlank = suggestion.text.trim() === '';

    const accept = (event) => {
        if (isSecondHalf(event)) return;
        if (isBlank || gets.length === 0) {
            setIsAsked(true);
            if (isBlank) showFirstField();
            return;
        }
        onDecide(
            Object.fromEntries(waiting.map((item) => [item.id, gets.includes(item) ? ACCEPTED : SKIPPED])),
            { title: 'Suggestion accepted', why: `For ${plural(gets.length, 'tutor')}.` },
        );
    };
    const skip = (event) => {
        if (isSecondHalf(event)) return;
        onDecide(Object.fromEntries(waiting.map((item) => [item.id, SKIPPED])), { title: 'Suggestion skipped', why: `${plural(waiting.length, 'tutor')} won’t see it.` });
    };

    return (
        <HeadingContextProvider value={2}>
            <PanelContainer data-feedback-panel="">
                <PanelHeader title={suggestion.title} actions={<PanelCloseAction onClick={onClose} />} />
                <PanelBody>
                    <div ref={formRef} style={column('var(--stack-xl)')}>
                        {suggestion.look && isOpen && <SectionMessage appearance="warning" title="Needs a look" headingLevel={3} dismissible={false}>{suggestion.look}</SectionMessage>}
                        <TextArea label="Next time, try" rows={2} value={suggestion.text} readOnly={!isOpen} onValueChange={(text) => onEdit({ text })} invalid={isAsked && isBlank} errorMessage={isAsked && isBlank ? 'Say what to try' : undefined} />
                        <TextArea label="Why it matters" labelMarker={isOpen ? 'optional' : undefined} rows={2} value={suggestion.why} readOnly={!isOpen} onValueChange={(why) => onEdit({ why })} />
                        <fieldset style={{ ...column('var(--stack-lg)'), margin: 0, padding: 0, border: 0 }}>
                            <legend className="body-default" style={{ padding: 0, marginBlockEnd: 'var(--stack-md)', fontWeight: 'var(--type-weight-medium)' }}>{plural(suggestion.items.length, 'tutor')}</legend>
                            {suggestion.items.map((item) => (item.status === TO_CHECK ? (
                                <Checkbox
                                    key={item.id}
                                    label={item.tutor}
                                    description={`${item.happened} ${momentWords(item.moment)}.`}
                                    checked={!leftOut.includes(item.tutor)}
                                    onCheckedChange={(on) => onLeftOut(on ? leftOut.filter((name) => name !== item.tutor) : [...leftOut, item.tutor])}
                                />
                            ) : (
                                <div key={item.id} style={{ ...row, justifyContent: 'space-between', alignItems: 'start' }}>
                                    <div style={column()}>
                                        <span className="body-default">{item.tutor}</span>
                                        <span className="body-sm" style={subtle}>{`${item.happened} ${momentWords(item.moment)}.`}</span>
                                    </div>
                                    <StatusTag appearance={TAGS[item.status].appearance}>{TAGS[item.status].text}</StatusTag>
                                </div>
                            )))}
                        </fieldset>
                        {isAsked && isOpen && gets.length === 0 && <p role="alert" className="body-sm" style={{ margin: 0, color: 'var(--ds-text-danger)' }}>Choose at least one tutor, or skip the suggestion.</p>}
                    </div>
                </PanelBody>
                <PanelFooter>
                    <div style={FOOTER}>
                        <PanelSteps noun="suggestion" onPrevious={onPrevious} onNext={onNext} />
                        {isOpen && (
                            <div style={row}>
                                <Button appearance="default" text="Skip" onClick={skip} data-agent-confirm={`Skips it for ${plural(waiting.length, 'tutor')}`} />
                                <Button appearance="primary" text={gets.length > 0 ? `Accept for ${plural(gets.length, 'tutor')}` : 'Accept'} onClick={accept} data-agent-confirm={`Puts it in ${plural(gets.length, 'coach review')}`} />
                            </div>
                        )}
                    </div>
                </PanelFooter>
            </PanelContainer>
        </HeadingContextProvider>
    );
};

SuggestionPanel.propTypes = {
    suggestion: PropTypes.object.isRequired,
    /** The tutors unticked. */
    leftOut: PropTypes.arrayOf(PropTypes.string).isRequired,
    onEdit: PropTypes.func.isRequired,
    onLeftOut: PropTypes.func.isRequired,
    /** Called with a status by item id, and what the Flag says. */
    onDecide: PropTypes.func.isRequired,
    onPrevious: PropTypes.func,
    onNext: PropTypes.func,
    onClose: PropTypes.func.isRequired,
};

/** Where an item came from, in words. */
const Source = ({ source }) => (
    <span className="body-sm" style={{ ...row, ...subtle, gap: 'var(--inline-sm)' }}>
        {source === 'AI' && <AiIcon size={12} />}
        {{ AI: 'Suggested by AI', You: 'Added by you', Reflections: 'From reflection records', 'Tips library': 'From the tips library' }[source]}
    </span>
);

Source.propTypes = { source: PropTypes.string.isRequired };

/** One item of a tutor's review: read, edited, accepted or skipped on its own. */
const WrapItem = ({ item, onEdit, onDecide, onChange, onRemove }) => {
    const [isEditing, setIsEditing] = useState(false);
    const formRef = useRef(null);
    const editRef = useRef(null);
    const wasEditing = useRef(false);
    const { showFirstField } = useBlockedSubmit(formRef);
    const { prompt, label } = kindOf(item.kind);
    const isOpen = item.status === TO_CHECK;
    const isBlank = item.text.trim() === '';
    useEffect(() => {
        if (isEditing) formRef.current?.querySelector('textarea')?.focus();
        else if (wasEditing.current) editRef.current?.focus();
        wasEditing.current = isEditing;
    }, [isEditing]);

    return (
        <Card surface="sunken" data-item={item.id}>
            <div ref={formRef} style={column('var(--stack-md)')}>
                <div style={{ ...row, justifyContent: 'space-between' }}>
                    <Heading as="h4" size="xs">{label}</Heading>
                    {!isOpen && <StatusTag appearance={TAGS[item.status].appearance}>{TAGS[item.status].text}</StatusTag>}
                </div>
                {isEditing ? (
                    <>
                        <TextArea label={prompt} rows={2} value={item.text} onValueChange={(text) => onEdit({ text })} invalid={isBlank} errorMessage={isBlank ? 'Write something, or skip the item' : undefined} />
                        <TextArea label="Why it matters" labelMarker="optional" rows={2} value={item.why} onValueChange={(why) => onEdit({ why })} />
                    </>
                ) : (
                    <>
                        <span className="body-default">{item.kind === IMPROVEMENT ? `${prompt}: ${item.text}` : item.text}</span>
                        {item.why && <span className="body-sm" style={subtle}>{item.why}</span>}
                    </>
                )}
                {item.happened && <span className="body-sm" style={subtle}>{item.happened}</span>}
                {item.moment && <span className="body-sm" style={subtle}>{`${momentWords(item.moment)}.`}</span>}
                <Source source={item.source} />
                <div style={{ ...row, flexWrap: 'wrap' }}>
                    {isEditing && <Button appearance="default" spacing="compact" text="Done editing" onClick={() => (isBlank ? showFirstField() : setIsEditing(false))} />}
                    {isOpen && !isEditing && (
                        <>
                            <Button appearance="default" spacing="compact" text="Accept" aria-label={`Accept: ${item.text}`} onClick={() => onDecide(ACCEPTED)} />
                            <Button appearance="subtle" spacing="compact" text="Skip" aria-label={`Skip: ${item.text}`} onClick={() => onDecide(SKIPPED)} />
                            <Button ref={editRef} appearance="subtle" spacing="compact" text="Edit" aria-label={`Edit: ${item.text}`} onClick={() => setIsEditing(true)} />
                        </>
                    )}
                    {!isOpen && item.source !== 'You' && <Button appearance="subtle" spacing="compact" text="Change" aria-label={`Change: ${item.text}`} onClick={onChange} />}
                    {item.source === 'You' && <Button appearance="subtle" spacing="compact" text="Remove" aria-label={`Remove: ${item.text}`} onClick={onRemove} />}
                </div>
            </div>
        </Card>
    );
};

WrapItem.propTypes = {
    item: PropTypes.object.isRequired,
    onEdit: PropTypes.func.isRequired,
    onDecide: PropTypes.func.isRequired,
    onChange: PropTypes.func.isRequired,
    onRemove: PropTypes.func.isRequired,
};

const NEW_ITEM = { kind: RECOGNITION, text: '', why: '' };

/** The supervisor's own item for a tutor: what kind, what to say and why it matters. */
const AddItem = ({ tutor, onAdd, onCancel }) => {
    const [item, setItem] = useState(NEW_ITEM);
    const [isAsked, setIsAsked] = useState(false);
    const formRef = useRef(null);
    const { showFirstField } = useBlockedSubmit(formRef);
    const isBlank = item.text.trim() === '';
    useEffect(() => { formRef.current?.querySelector('input')?.focus(); }, []);
    return (
        <Card surface="sunken" data-testid="add-item">
            <div ref={formRef} style={column('var(--stack-lg)')}>
                <RadioGroup legend={`Add to ${firstNameOf(tutor)}’s review`} orientation="inline" options={KINDS.map(({ value, label }) => ({ value, label }))} value={item.kind} onValueChange={(kind) => setItem({ ...item, kind })} />
                <TextArea label={kindOf(item.kind).prompt} rows={2} value={item.text} onValueChange={(text) => setItem({ ...item, text })} invalid={isAsked && isBlank} errorMessage={isAsked && isBlank ? 'Write what to say' : undefined} />
                <TextArea label="Why it matters" labelMarker="optional" rows={2} value={item.why} onValueChange={(why) => setItem({ ...item, why })} />
                <div style={row}>
                    <Button
                        appearance="primary"
                        text="Add item"
                        onClick={(event) => {
                            if (isSecondHalf(event)) return;
                            if (isBlank) {
                                setIsAsked(true);
                                showFirstField();
                            } else onAdd({ ...item, text: item.text.trim(), why: item.why.trim() });
                        }}
                    />
                    <Button appearance="default" text="Cancel" onClick={onCancel} />
                </div>
            </div>
        </Card>
    );
};

AddItem.propTypes = { tutor: PropTypes.string.isRequired, onAdd: PropTypes.func.isRequired, onCancel: PropTypes.func.isRequired };

/**
 * One tutor's coach review: what went well, what to try and a tip, each
 * accepted, edited or skipped, and anything the supervisor adds. Accept all
 * takes what is still to check.
 */
export const WrapPanel = ({ wrap, defaultIsAdding = false, onEdit, onDecide, onAdd, onRemove, onReopen, onPrevious, onNext, onClose }) => {
    const [isAdding, setIsAdding] = useState(defaultIsAdding);
    const addRef = useRef(null);
    const bodyRef = useRef(null);
    const next = useRef(null);
    const openId = useRef(wrap.id);
    useEffect(() => {
        if (openId.current !== wrap.id) setIsAdding(false);
        openId.current = wrap.id;
    }, [wrap.id]);
    // A decided item's buttons go with the decision: focus stays on the item, or on Add an item once one was added.
    useEffect(() => {
        const target = next.current?.();
        next.current = null;
        target?.focus();
    });
    const first = firstNameOf(wrap.tutor);
    const waiting = wrap.items.filter((item) => item.status === TO_CHECK);
    const onItem = (id) => () => bodyRef.current?.querySelector(`[data-item="${id}"] button`);

    const all = (event) => {
        if (isSecondHalf(event)) return;
        onDecide(Object.fromEntries(waiting.map((item) => [item.id, ACCEPTED])), { title: `${first}’s review accepted`, why: `${plural(waiting.length, 'item')}. It goes to ${first} today.` }, true);
    };

    return (
        <HeadingContextProvider value={2}>
            <PanelContainer data-feedback-panel="">
                <PanelHeader title={wrap.tutor} actions={<PanelCloseAction onClick={onClose} />} />
                <PanelBody>
                    <div ref={bodyRef} style={column('var(--stack-lg)')}>
                        {wrap.look && <SectionMessage appearance="warning" title="Needs a look" headingLevel={3} dismissible={false}>{wrap.look}</SectionMessage>}
                        {wrap.items.map((item) => (
                            <WrapItem
                                key={item.id}
                                item={item}
                                onEdit={(change) => onEdit(item.id, change)}
                                onDecide={(status) => {
                                    next.current = onItem(item.id);
                                    onDecide({ [item.id]: status }, { title: status === ACCEPTED ? 'Item accepted' : 'Item skipped', why: `${kindOf(item.kind).label}, in ${first}’s review.` });
                                }}
                                onChange={() => {
                                    next.current = onItem(item.id);
                                    onReopen(item.id);
                                }}
                                onRemove={() => {
                                    next.current = () => addRef.current;
                                    onRemove(item.id);
                                }}
                            />
                        ))}
                        {isAdding ? (
                            <AddItem
                                tutor={wrap.tutor}
                                onAdd={(item) => {
                                    next.current = () => addRef.current;
                                    onAdd(item);
                                    setIsAdding(false);
                                }}
                                onCancel={() => {
                                    next.current = () => addRef.current;
                                    setIsAdding(false);
                                }}
                            />
                        ) : <div><Button ref={addRef} appearance="default" iconBefore="plus" text="Add an item" onClick={() => setIsAdding(true)} /></div>}
                    </div>
                </PanelBody>
                <PanelFooter>
                    <div style={FOOTER}>
                        <PanelSteps noun="tutor" onPrevious={onPrevious} onNext={onNext} />
                        {waiting.length > 0 && <Button appearance="primary" text={`Accept ${waiting.length === wrap.items.length ? 'all' : 'the rest'} (${waiting.length})`} onClick={all} data-agent-confirm={`Accepts ${plural(waiting.length, 'item')} in ${first}’s review`} />}
                    </div>
                </PanelFooter>
            </PanelContainer>
        </HeadingContextProvider>
    );
};

WrapPanel.propTypes = {
    /** A tutor's items, as `useFeedback` gives them. */
    wrap: PropTypes.object.isRequired,
    /** Opens with Add an item started. */
    defaultIsAdding: PropTypes.bool,
    onEdit: PropTypes.func.isRequired,
    /** Called with a status by item id, what the Flag says, and whether it was all of them. */
    onDecide: PropTypes.func.isRequired,
    onAdd: PropTypes.func.isRequired,
    onRemove: PropTypes.func.isRequired,
    onReopen: PropTypes.func.isRequired,
    onPrevious: PropTypes.func,
    onNext: PropTypes.func,
    onClose: PropTypes.func.isRequired,
};
