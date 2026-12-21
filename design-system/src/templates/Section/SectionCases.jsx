import React from 'react';
import { HeadingLevelContext } from '@/lib/headingLevel';
import { showCode } from '@/storybook-docs/lib/show-code.js';
import * as Example from './SectionExamples.jsx';
import examplesSource from './SectionExamples.jsx?raw';
import { CODE as TABLE_CODE } from '../Table/TableCases.jsx';

export { FiltersInHeader, FramedTable, OneTablePerSection, PlainTable, SecondToolbar, TwoTables } from '../Table/TableCases.jsx';

/**
 * The do and don't examples of the Section container page: each one is an
 * example from `SectionExamples.jsx`, kept off Storybook's docs styles and
 * below the page outline here, and Show code prints the example's own source.
 */

/** The table pairs belong to the Table page's examples; the Section page's rules about a table in a Section print their source from there. */
const { PlainTable, FramedTable, FiltersInHeader, SecondToolbar, OneTablePerSection, TwoTables } = TABLE_CODE;

export const CODE = {
    PlainTable, FramedTable, FiltersInHeader, SecondToolbar, OneTablePerSection, TwoTables,
    ...showCode(examplesSource, [
    'CardStandsAlone',
    'SectionRepeatsCard',
    'TitleRowAboveHeaderRows',
    'TitleInViewsRow',
    'ActionsInTitleRow',
    'ActionsInTwoHomes',
    'RightSideInOrder',
    'RightSideCrowded',
    'SaveUnderFields',
    'FooterCommits',
    ]),
};

/** The printed source of the page's live stories: each is an example from `SectionExamples.jsx`, staged by the story. */
export const STORY_CODE = showCode(examplesSource, [
    'SectionAnatomy',
    'SearchableStudents',
    'LoadingSearchAndFilters',
    'LoadingViews',
    'LoadingFullHeader',
    'TitleHidden',
    'DetailExpand',
    'ListType',
    'ReflectionQueue',
    'MainAndSide',
    'GuardianForm',
    'FullHeaderRows',
    'FiltersApplied',
    'NoViews',
    'ViewsOnly',
    'ManyFilters',
    'WrappedFilters',
    'RowsSelected',
    'NarrowHeader',
    'SubsectionHeader',
    'SideAtEnd',
    'FilterSideStudents',
    'FilterSideStudentsCompact',
    'FilterSideStudentsNarrow',
    'WithTable',
    'EmptyInTable',
    'ReflectionsAnatomy',
]);

const unstyled = (Example) => {
    const Wrapped = () => (
        <div className="sb-unstyled">
            <HeadingLevelContext.Provider value={5}>
                <Example />
            </HeadingLevelContext.Provider>
        </div>
    );
    return Wrapped;
};

export const TitleRowAboveHeaderRows = unstyled(Example.TitleRowAboveHeaderRows);
export const TitleInViewsRow = unstyled(Example.TitleInViewsRow);
export const CardStandsAlone = unstyled(Example.CardStandsAlone);
export const SectionRepeatsCard = unstyled(Example.SectionRepeatsCard);
export const ActionsInTitleRow = unstyled(Example.ActionsInTitleRow);
export const ActionsInTwoHomes = unstyled(Example.ActionsInTwoHomes);
export const RightSideInOrder = unstyled(Example.RightSideInOrder);
export const RightSideCrowded = unstyled(Example.RightSideCrowded);
export const SaveUnderFields = unstyled(Example.SaveUnderFields);
export const FooterCommits = unstyled(Example.FooterCommits);
