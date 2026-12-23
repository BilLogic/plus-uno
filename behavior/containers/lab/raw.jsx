/* The same nesting on ui-sdk alone, with no PLUS code, to tell whose behavior it is. */
import React, { useEffect, useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger, PopoverTitle } from '@ui-sdk/react/popover';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/react/menu';
import { Dialog, DialogContent, DialogTitle, DialogTrigger, DialogClose } from '@ui-sdk/react/dialog';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs';
import { Pagination, PaginationItem, PaginationLink, PaginationList, PaginationNext, PaginationPrevious } from '@ui-sdk/react/pagination';
import { log } from './log';

const Pop = ({ name, title, children }) => (
    <Popover modal={false} onOpenChange={(next, d) => log(`${name} ${next}`, d.reason)}>
        <PopoverTrigger>{name}</PopoverTrigger>
        <PopoverContent><PopoverTitle>{title}</PopoverTitle><button type="button">In {name}</button>{children}</PopoverContent>
    </Popover>
);
export const RawPopups = () => (
    <main style={{ padding: 60 }}><h1>Lab</h1>
        <Pop name="One" title="First"><Pop name="Two" title="Second"><Pop name="Three" title="Third" /></Pop></Pop>
        <button type="button">After</button><div style={{ height: 500 }} />
    </main>
);
export const RawPopupMenu = () => (
    <main style={{ padding: 60 }}><h1>Lab</h1>
        <Pop name="One" title="First"><Menu modal={false} onOpenChange={(next, d) => log(`menu ${next}`, d.reason)}><MenuTrigger>More</MenuTrigger><MenuContent><MenuItem value="a">First row</MenuItem></MenuContent></Menu></Pop>
        <button type="button">After</button><div style={{ height: 500 }} />
    </main>
);
export const RawDialog = () => {
    const [open, setOpen] = useState(false);
    return <main><h1>Lab</h1><Dialog open={open} onOpenChange={setOpen}><DialogTrigger>Open modal</DialogTrigger><DialogContent><DialogTitle>Edit</DialogTitle><button type="button" onClick={() => { log('save'); setOpen(false); }}>Save</button><DialogClose>Close</DialogClose></DialogContent></Dialog></main>;
};
export const RawPagination = () => { const [pageCount, setCount] = useState(10); useEffect(() => { window.set = (next) => setCount(next.pageCount); }, []); return <main><h1>Lab</h1><Pagination pageCount={pageCount} defaultPage={9}><PaginationList>{({ items }) => <><PaginationItem><PaginationPrevious>Previous</PaginationPrevious></PaginationItem>{items.map((i) => typeof i === 'number' && <PaginationItem key={i}><PaginationLink page={i} /></PaginationItem>)}<PaginationItem><PaginationNext>Next</PaginationNext></PaginationItem></>}</PaginationList></Pagination></main>; };
export const RawTabs = () => <main><h1>Lab</h1><Tabs defaultValue="a"><TabsList aria-label="Views"><TabsTab value="a">Alpha</TabsTab><TabsTab value="b">Beta</TabsTab></TabsList><TabsPanel value="a"><button type="button">In panel 0</button></TabsPanel><TabsPanel value="b">B</TabsPanel></Tabs></main>;

/** ui-sdk alone, with its popups drawn in the body as PLUS draws them. */
const BodyPop = ({ name, title, children }) => (
    <Popover modal={false} container={document.body} onOpenChange={(next, d) => log(`${name} ${next}`, d.reason)}>
        <PopoverTrigger>{name}</PopoverTrigger>
        <PopoverContent container={document.body}><PopoverTitle>{title}</PopoverTitle><button type="button" onClick={() => log(`in ${name}`)}>In {name}</button>{children}</PopoverContent>
    </Popover>
);
export const RawPopupsInBody = () => (
    <main style={{ padding: 60 }}><h1>Lab</h1>
        <BodyPop name="One" title="First"><BodyPop name="Two" title="Second" /></BodyPop>
        <button type="button">After</button>
    </main>
);
export const RawMenu = () => (
    <main style={{ padding: 60 }}><h1>Lab</h1>
        <Menu modal={false} onOpenChange={(next, d) => log(`menu ${next}`, d.reason)} onAction={(v) => log('row', v)}><MenuTrigger>More</MenuTrigger><MenuContent><MenuItem value="a">First row</MenuItem></MenuContent></Menu>
    </main>
);
