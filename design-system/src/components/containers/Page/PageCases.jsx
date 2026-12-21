import React from 'react';
import { HeadingLevelContext } from '@/lib/headingLevel';
import { showCode } from '@/storybook-docs/lib/show-code.js';
import { CaseSurface } from '@/storybook-docs/lib/case-surface.jsx';
import * as Example from './PageExamples.jsx';
import examplesSource from './PageExamples.jsx?raw';

/**
 * The live do and don't examples of the Page container page, built from
 * `Page`, `PageHeader`, `Section`, `PopupSelect`, `Tabs` and `Button`.
 */

const InDocs = ({ children }) => (
    <CaseSurface border="none" padding="none" surface={false}>
        <HeadingLevelContext.Provider value={5}>
            {children}
        </HeadingLevelContext.Provider>
    </CaseSurface>
);

/** The Show code for each example that prints, read from `PageExamples.jsx`. */
export const CODE = showCode(examplesSource, [
    'HeaderIsTheH1',
    'SectionsAsTitles',
    'AreaPageTitleAlone',
    'BreadcrumbOnAreaPage',
    'OneLineDescription',
    'ParagraphUnderTitle',
    'AddInTitleRow',
    'AddTwice',
    'OneTabSystem',
    'TwoTabSystems',
    'NestedPageWithBreadcrumb',
    'NestedPageWithoutBreadcrumb',
    'ShortPageTitle',
    'WrappingPageTitle',
    'TitleAndOneAction',
    'EveryHeaderPartOn',
]);

/** The page header is the page's one h1; the Section under it opens at h2. */
export const HeaderIsTheH1 = () => <InDocs><Example.HeaderIsTheH1 /></InDocs>;

/** Sections standing in for the title: two page-level headings and no page header. */
export const SectionsAsTitles = () => <InDocs><Example.SectionsAsTitles /></InDocs>;

/** An area page: the title alone, with nothing above it. */
export const AreaPageTitleAlone = () => <InDocs><Example.AreaPageTitleAlone /></InDocs>;

/** A breadcrumb on an area page, repeating the Sidebar's place. */
export const BreadcrumbOnAreaPage = () => <InDocs><Example.BreadcrumbOnAreaPage /></InDocs>;

/** One detail line under the title. */
export const OneLineDescription = () => <InDocs><Example.OneLineDescription /></InDocs>;

/** A paragraph under the title pushes the first Section down. */
export const ParagraphUnderTitle = () => <InDocs><Example.ParagraphUnderTitle /></InDocs>;

/** "Add" is the Section's one action, in its title row; the page header carries only page actions. */
export const AddInTitleRow = () => <InDocs><Example.AddInTitleRow /></InDocs>;

/** The same Primary twice: in the page header and in the Section's title row. */
export const AddTwice = () => <InDocs><Example.AddTwice /></InDocs>;

/** Under page tabs the Section has no views row; Status is a quick filter after Search. */
export const OneTabSystem = () => <InDocs><Example.OneTabSystem /></InDocs>;

/** Pill views under page tabs: two tab systems on one page. */
export const TwoTabSystems = () => <InDocs><Example.TwoTabSystems /></InDocs>;

/** Breadcrumbs on a nested page. */
export const NestedPageWithBreadcrumb = () => <InDocs><Example.NestedPageWithBreadcrumb /></InDocs>;

/** Nested page with no way back. */
export const NestedPageWithoutBreadcrumb = () => <InDocs><Example.NestedPageWithoutBreadcrumb /></InDocs>;

/** A short noun. */
export const ShortPageTitle = () => <InDocs><Example.ShortPageTitle /></InDocs>;

/** A title that wraps and pushes actions down. */
export const WrappingPageTitle = () => <InDocs><Example.WrappingPageTitle /></InDocs>;

/** Title and one action. */
export const TitleAndOneAction = () => <InDocs><Example.TitleAndOneAction /></InDocs>;

/** Breadcrumbs, actions and bottom bar all on. */
export const EveryHeaderPartOn = () => <InDocs><Example.EveryHeaderPartOn /></InDocs>;
