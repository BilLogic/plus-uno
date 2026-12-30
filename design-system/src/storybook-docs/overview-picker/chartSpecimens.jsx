import React from 'react';

import BarChart from '../../dataviz/comparison/BarChart/BarChart';
import BulletChart from '../../dataviz/comparison/BulletChart/BulletChart';
import ColumnRangeChart from '../../dataviz/comparison/ColumnRangeChart/ColumnRangeChart';
import DotRows from '../../dataviz/comparison/DotRows/DotRows';
import DumbbellChart from '../../dataviz/comparison/DumbbellChart/DumbbellChart';
import LollipopChart from '../../dataviz/comparison/LollipopChart/LollipopChart';
import ParetoChart from '../../dataviz/comparison/ParetoChart/ParetoChart';
import RadarChart from '../../dataviz/comparison/RadarChart/RadarChart';
import SmartBarChart from '../../dataviz/comparison/SmartBarChart/SmartBarChart';
import StackedBarChart from '../../dataviz/comparison/StackedBarChart/StackedBarChart';
import BubbleChart from '../../dataviz/correlation/BubbleChart/BubbleChart';
import PackedBubbleChart from '../../dataviz/correlation/PackedBubbleChart/PackedBubbleChart';
import ScatterChart from '../../dataviz/correlation/ScatterChart/ScatterChart';
import VennDiagram from '../../dataviz/correlation/VennDiagram/VennDiagram';
import BoxPlotChart from '../../dataviz/distribution/BoxPlotChart/BoxPlotChart';
import HeatmapChart from '../../dataviz/distribution/HeatmapChart/HeatmapChart';
import HistogramChart from '../../dataviz/distribution/HistogramChart/HistogramChart';
import VariwidthChart from '../../dataviz/distribution/VariwidthChart/VariwidthChart';
import ArcDiagram from '../../dataviz/flow-and-relationships/ArcDiagram/ArcDiagram';
import DependencyWheel from '../../dataviz/flow-and-relationships/DependencyWheel/DependencyWheel';
import FunnelChart from '../../dataviz/flow-and-relationships/FunnelChart/FunnelChart';
import NetworkGraph from '../../dataviz/flow-and-relationships/NetworkGraph/NetworkGraph';
import OrganizationChart from '../../dataviz/flow-and-relationships/OrganizationChart/OrganizationChart';
import SankeyDiagram from '../../dataviz/flow-and-relationships/SankeyDiagram/SankeyDiagram';
import TreegraphChart from '../../dataviz/flow-and-relationships/TreegraphChart/TreegraphChart';
import WordCloud from '../../dataviz/flow-and-relationships/WordCloud/WordCloud';
import DonutChart from '../../dataviz/part-to-whole/DonutChart/DonutChart';
import GaugeChart from '../../dataviz/part-to-whole/GaugeChart/GaugeChart';
import ParliamentChart from '../../dataviz/part-to-whole/ParliamentChart/ParliamentChart';
import PieChart from '../../dataviz/part-to-whole/PieChart/PieChart';
import PyramidChart from '../../dataviz/part-to-whole/PyramidChart/PyramidChart';
import SunburstChart from '../../dataviz/part-to-whole/SunburstChart/SunburstChart';
import TreemapChart from '../../dataviz/part-to-whole/TreemapChart/TreemapChart';
import AreaChart from '../../dataviz/temporal/AreaChart/AreaChart';
import AreaRangeChart from '../../dataviz/temporal/AreaRangeChart/AreaRangeChart';
import ComboChart from '../../dataviz/temporal/ComboChart/ComboChart';
import LineChart from '../../dataviz/temporal/LineChart/LineChart';
import Sparkline from '../../dataviz/temporal/Sparkline/Sparkline';
import StreamgraphChart from '../../dataviz/temporal/StreamgraphChart/StreamgraphChart';
import TimelineChart from '../../dataviz/temporal/TimelineChart/TimelineChart';
import WaterfallChart from '../../dataviz/temporal/WaterfallChart/WaterfallChart';
import XRangeChart from '../../dataviz/temporal/XRangeChart/XRangeChart';
import { CATEGORICAL } from '../../dataviz/palette';

/**
 * The smallest honest picture of each chart, for the Data visualizations
 * picker: the real component with a few values, keyed by its docs title.
 * `height` is the tile's picture.
 */
const DAY = 86400000;
const MONDAY = Date.UTC(2026, 8, 7);
const pairs = (rows) => rows.map(([name, value], i) => ({ name, value, id: String(i) }));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May'];
const TREE = [
    { id: '0', parent: '', name: 'All' },
    { id: '1', parent: '0', name: 'CMU' },
    { id: '2', parent: '0', name: 'Pitt' },
    { id: '1.1', parent: '1', name: 'Lincoln', value: 10 },
    { id: '1.2', parent: '1', name: 'Roosevelt', value: 8 },
    { id: '2.1', parent: '2', name: 'North', value: 9 },
    { id: '2.2', parent: '2', name: 'South', value: 7 },
];
const LINKS = [['Algebra', 'Geometry', 14], ['Algebra', 'Physics', 18], ['Geometry', 'Physics', 9], ['Physics', 'Chemistry', 12], ['Algebra', 'Statistics', 11]];

export const CHART_SPECIMENS = {
    'Bar chart': (height) => <BarChart height={height} categories={['Math', 'Science', 'History', 'Art']} series={[{ name: 'Fall', data: [50, 40, 35, 60] }, { name: 'Spring', data: [65, 55, 45, 70] }]} />,
    'Bullet chart': (height) => <BulletChart height={height} categories={['Completion', 'Attendance', 'Reflections']} data={[{ y: 78, target: 85 }, { y: 92, target: 90 }, { y: 64, target: 75 }]} />,
    'Column range chart': (height) => <ColumnRangeChart height={height} sort={false} categories={['Mon', 'Tue', 'Wed', 'Thu', 'Fri']} data={[{ low: 9, high: 17 }, { low: 10, high: 18 }, { low: 9, high: 16 }, { low: 11, high: 19 }, { low: 9, high: 15 }]} />,
    'Dot rows': () => <DotRows rows={[{ name: 'Bram Lindqvist', marks: [true, true, true] }, { name: 'Tamsin Oduya', marks: [false, true, false] }, { name: 'Leo Marsh', marks: [false, false, true] }]} />,
    'Dumbbell chart': (height) => <DumbbellChart height={height} categories={['Alice', 'Bob', 'Carol', 'David']} data={[{ low: 65, high: 92 }, { low: 58, high: 78 }, { low: 72, high: 85 }, { low: 45, high: 82 }]} lowLabel="Pre-test" highLabel="Post-test" />,
    'Lollipop chart': (height) => <LollipopChart height={height} categories={['Alice', 'Bob', 'Carol', 'David', 'Eve']} data={[95, 88, 78, 72, 58]} />,
    'Pareto chart': (height) => <ParetoChart height={height} categories={['Login', 'Payment', 'Video', 'Schedule', 'Other']} data={[45, 28, 15, 8, 4]} />,
    'Radar chart': (height) => <RadarChart height={height} categories={['Algebra', 'Geometry', 'Fractions', 'Reading', 'Writing']} series={[{ name: 'Planned', data: [45, 30, 50, 40, 35] }, { name: 'Completed', data: [42, 35, 45, 30, 30] }]} />,
    'Smart bar chart': (height) => <SmartBarChart height={height} sort={false} data={[{ letter: 'S', height: '90' }, { letter: 'M', height: '70' }, { letter: 'A', height: '55' }, { letter: 'R', height: '40' }, { letter: 'T', height: '65' }]} />,
    'Stacked bar chart': (height) => <StackedBarChart height={height} dates={['Mon', 'Tue', 'Wed', 'Thu']} data={[[20, 80], [40, 60], [55, 45], [30, 70]].map(([a, b]) => ({ segments: [{ value: String(a), color: CATEGORICAL[0], height: String(a) }, { value: String(b), color: CATEGORICAL[1], height: String(b) }] }))} />,
    'Bubble chart': (height) => <BubbleChart height={height} data={[{ name: 'Class A', data: [[12, 75, 8], [18, 82, 12], [24, 88, 15], [30, 92, 20]] }, { name: 'Class B', data: [[10, 70, 6], [16, 76, 10], [22, 80, 9]] }]} />,
    'Packed bubble chart': (height) => <PackedBubbleChart height={height} splitSeries={false} data={[{ name: 'CMU', data: pairs([['Lincoln', 250], ['Washington', 180], ['Jefferson', 120]]) }, { name: 'Pitt', data: pairs([['Roosevelt', 200], ['Adams', 150], ['Monroe', 90]]) }]} />,
    'Scatter chart': (height) => <ScatterChart height={height} data={[{ name: 'Grade 7', data: [[30, 62], [45, 68], [60, 75], [75, 78], [90, 82], [55, 72]] }, { name: 'Grade 8', data: [[35, 70], [50, 78], [65, 83], [80, 88], [95, 93]] }]} />,
    'Venn diagram': (height) => <VennDiagram height={height} data={[{ sets: ['Math'], value: 5, name: 'Math' }, { sets: ['Science'], value: 5, name: 'Science' }, { sets: ['Math', 'Science'], value: 2, name: 'Both' }]} />,
    'Box plot chart': (height) => <BoxPlotChart height={height} categories={['A', 'B', 'C', 'D']} data={[[55, 68, 78, 88, 96], [60, 72, 82, 90, 98], [48, 62, 74, 85, 94], [65, 75, 85, 92, 99]]} />,
    'Heatmap chart': (height) => <HeatmapChart height={height} xCategories={['Mon', 'Tue', 'Wed']} yCategories={['9am', '10am', '11am']} data={[[0, 0, 12], [0, 1, 25], [0, 2, 42], [1, 0, 18], [1, 1, 55], [1, 2, 32], [2, 0, 48], [2, 1, 28], [2, 2, 15]]} />,
    'Histogram chart': (height) => <HistogramChart height={height} binWidth={10} data={[65, 72, 78, 82, 85, 88, 90, 92, 75, 80, 68, 74, 79, 83, 86, 89, 91, 95, 77, 81, 58, 62, 70, 76, 84]} />,
    'Variwidth chart': (height) => <VariwidthChart height={height} data={[{ name: 'Math', y: 85, z: 120 }, { name: 'English', y: 82, z: 95 }, { name: 'History', y: 88, z: 45 }, { name: 'Art', y: 92, z: 30 }]} />,
    'Arc diagram': (height) => <ArcDiagram height={height} data={LINKS} />,
    'Dependency wheel': (height) => <DependencyWheel height={height} data={LINKS} />,
    'Funnel chart': (height) => <FunnelChart height={height} data={[{ name: 'Applied', y: 640 }, { name: 'Screened', y: 480 }, { name: 'Trained', y: 390 }, { name: 'Led a session', y: 290 }]} />,
    'Network graph': (height) => <NetworkGraph height={height} data={[['Math', 'Algebra'], ['Math', 'Geometry'], ['Math', 'Calculus'], ['Algebra', 'Functions'], ['Geometry', 'Shapes']]} />,
    'Organization chart': (height) => <OrganizationChart height={height} data={[['Director', 'Math'], ['Director', 'Literacy'], ['Math', 'Cohort A'], ['Math', 'Cohort B']]} />,
    'Sankey diagram': (height) => <SankeyDiagram height={height} data={[['School', 'First session', 140], ['Teacher', 'First session', 85], ['First session', 'Algebra', 130], ['First session', 'Reading', 95]]} />,
    'Treegraph chart': (height) => <TreegraphChart height={height} data={[{ id: 'math', name: 'Math' }, { id: 'ratios', parent: 'math', name: 'Ratios' }, { id: 'eq', parent: 'math', name: 'Equations' }, { id: 'rates', parent: 'ratios', name: 'Rates' }, { id: 'linear', parent: 'eq', name: 'Linear' }]} />,
    'Word cloud': (height) => <WordCloud height={height} data={[['Patient', 18], ['Helpful', 28], ['Encouraging', 22], ['Clear', 24], ['Prepared', 16], ['Supportive', 20], ['Engaging', 15], ['Kind', 12]].map(([name, weight]) => ({ name, weight }))} />,
    'Donut chart': (height) => <DonutChart height={height} size={height} value="75%" label="Done" segments={[{ value: 75, color: CATEGORICAL[0], label: 'Done' }, { value: 25, color: CATEGORICAL[1], label: 'Left' }]} />,
    'Gauge chart': (height) => <GaugeChart height={height} value={75} label="Completion" />,
    'Parliament chart': (height) => <ParliamentChart height={height} data={[{ name: 'Grade 6', value: 18 }, { name: 'Grade 7', value: 24 }, { name: 'Grade 8', value: 35 }, { name: 'Grade 9', value: 12 }]} />,
    'Pie chart': (height) => <PieChart height={height} data={[{ name: 'Reading', y: 28 }, { name: 'Math', y: 45 }, { name: 'Science', y: 15 }, { name: 'Writing', y: 12 }]} />,
    'Pyramid chart': (height) => <PyramidChart height={height} data={[{ name: 'Referred', value: 1200 }, { name: 'Enrolled', value: 840 }, { name: 'Weekly', value: 510 }, { name: 'Met goal', value: 230 }]} />,
    'Sunburst chart': (height) => <SunburstChart height={height} data={TREE} />,
    'Treemap chart': (height) => <TreemapChart height={height} data={[{ name: 'Math', value: 1240 }, { name: 'Reading', value: 860 }, { name: 'Science', value: 520 }, { name: 'Writing', value: 310 }]} />,
    'Area chart': (height) => <AreaChart height={height} categories={['Q1', 'Q2', 'Q3', 'Q4']} data={[{ name: 'Math', data: [500, 700, 800, 1000] }, { name: 'Reading', data: [300, 400, 500, 600] }]} />,
    'Area range chart': (height) => <AreaRangeChart height={height} data={[[1, 54, 78], [2, 56, 80], [3, 58, 83], [4, 60, 84], [5, 62, 86], [6, 65, 89], [7, 68, 91]]} />,
    'Combo chart': (height) => <ComboChart height={height} categories={MONTHS} barData={[{ name: 'Sessions', data: [100, 200, 150, 300, 250] }]} lineData={[{ name: 'Attendance', data: [84, 88, 86, 92, 90], yAxis: 1 }]} />,
    'Line chart': (height) => <LineChart height={height} categories={MONTHS} data={[{ name: '2025', data: [100, 120, 140, 130, 150] }, { name: '2026', data: [130, 150, 160, 180, 200] }]} />,
    Sparkline: (height) => <Sparkline width={200} height={Math.round(height / 3)} label="Average score" data={[64, 70, 68, 74, 77, 79, 82]} categories={['1', '2', '3', '4', '5', '6', '7']} />,
    'Streamgraph chart': (height) => <StreamgraphChart height={height} categories={MONTHS} series={[{ name: 'Math', data: [100, 120, 150, 180, 200] }, { name: 'Science', data: [80, 95, 110, 130, 145] }, { name: 'English', data: [60, 70, 85, 100, 115] }]} />,
    'Timeline chart': (height) => <TimelineChart height={height} data={[{ name: 'Apply', label: 'Apply' }, { name: 'Assess', label: 'Assess' }, { name: 'Enroll', label: 'Enroll' }]} />,
    'Waterfall chart': (height) => <WaterfallChart height={height} categories={['Start', 'Joined', 'Left', 'Now']} data={[{ y: 420 }, 85, -30, { isSum: true }]} />,
    'X-range chart': (height) => <XRangeChart height={height} categories={['Tutor A', 'Tutor B', 'Tutor C']} data={[{ start: MONDAY, end: MONDAY + DAY, y: 0, name: 'Lincoln' }, { start: MONDAY + DAY * 2, end: MONDAY + DAY * 3, y: 0, name: 'Roosevelt' }, { start: MONDAY, end: MONDAY + DAY * 2, y: 1, name: 'North' }, { start: MONDAY + DAY, end: MONDAY + DAY * 4, y: 2, name: 'South' }]} />,
};
