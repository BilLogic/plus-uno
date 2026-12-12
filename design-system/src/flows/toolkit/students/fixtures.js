/**
 * Toolkit › Students fixtures: everyone a tutor has tutored this semester, as
 * the Students list reads them on Thursday, Nov 19. Fictional people only.
 *
 * A student's `status` is how their week stands: `needs` (Needs support),
 * `reward` (Eligible for reward) or `null` (On track). `last` is the date of
 * their last session as the list writes it, and `lastSort` the same date as a
 * number that sorts.
 */

/** The Avatar grounds the list cycles through, one per student in order. */
const TINTS = ['purple', 'teal', 'yellow', 'blue', 'green', 'magenta'];

/** "Tue, Nov 17" as 20261117, so a sort is by date and not by the words. */
const MONTHS = { Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
const sortableDate = (text) => {
    const [, month, day] = text.match(/(\w{3}) (\d+)$/);
    return 2026_00_00 + MONTHS[month] * 100 + Number(day);
};

const initialsOf = (name) => name.split(' ').map((word) => word[0]).join('');

const student = ([id, name, status, last], index) => ({
    id,
    name,
    initials: initialsOf(name),
    color: TINTS[index % TINTS.length],
    status,
    last,
    lastSort: sortableDate(last),
});

/** A tutor's 27 students, in the order the list draws them before a sort. */
const TUTOR_ROWS = [
    ['kiera-wintervale', 'Kiera Wintervale', 'needs', 'Tue, Nov 17'],
    ['baxter-ellington', 'Baxter Ellington', 'reward', 'Tue, Nov 17'],
    ['milo-thorne', 'Milo Thorne', null, 'Tue, Nov 17'],
    ['jose-delgado', 'Jose Delgado', 'reward', 'Thu, Nov 12'],
    ['theo-lambert', 'Theo Lambert', null, 'Thu, Nov 12'],
    ['ana-silva', 'Ana Silva', null, 'Mon, Nov 16'],
    ['dev-patil', 'Dev Patil', 'needs', 'Mon, Nov 16'],
    ['luis-morales', 'Luis Morales', 'reward', 'Mon, Nov 16'],
    ['jayden-cole', 'Jayden Cole', null, 'Tue, Nov 10'],
    ['amara-okoye', 'Amara Okoye', 'reward', 'Tue, Nov 10'],
    ['lucas-ferreira', 'Lucas Ferreira', null, 'Thu, Nov 5'],
    ['sofia-garcia', 'Sofia Garcia', null, 'Thu, Nov 5'],
    ['noah-turner', 'Noah Turner', 'needs', 'Tue, Nov 3'],
    ['isla-grant', 'Isla Grant', null, 'Tue, Nov 3'],
    ['mateo-ruiz', 'Mateo Ruiz', null, 'Thu, Oct 29'],
    ['zoe-hughes', 'Zoe Hughes', null, 'Thu, Oct 29'],
    ['caleb-moore', 'Caleb Moore', 'reward', 'Tue, Oct 27'],
    ['hana-sato', 'Hana Sato', null, 'Tue, Oct 27'],
    ['grace-liu', 'Grace Liu', null, 'Mon, Nov 9'],
    ['omar-aziz', 'Omar Aziz', 'needs', 'Mon, Nov 9'],
    ['ruby-hayes', 'Ruby Hayes', null, 'Mon, Nov 2'],
    ['felix-novak', 'Felix Novak', null, 'Mon, Nov 2'],
    ['leah-brooks', 'Leah Brooks', 'reward', 'Mon, Oct 26'],
    ['eli-kaplan', 'Eli Kaplan', null, 'Mon, Oct 26'],
    ['rio-okoye', 'Rio Okoye', null, 'Mon, Oct 19'],
    ['tariq-aziz', 'Tariq Aziz', null, 'Mon, Oct 19'],
    ['noor-haddad', 'Noor Haddad', null, 'Thu, Oct 22'],
];

export const TUTOR_STUDENTS = TUTOR_ROWS.map(student);

// A lead tutor sees everyone across the groups they lead: the tutor's 27, then 162 more.
const FIRST = ['Ivy', 'Omar', 'Lena', 'Marco', 'Priya', 'Caleb', 'Nia', 'Owen', 'Tess', 'Arjun', 'Maya', 'Gus', 'Hana', 'Eli', 'Rosa', 'Kai', 'June', 'Ravi', 'Dana', 'Teo'];
const LAST = ['Brennan', 'Castillo', 'Doyle', 'Estrada', 'Farouk', 'Gallo', 'Hendrix', 'Ibarra', 'Joshi', 'Keller', 'Lund', 'Moreau', 'Nakamura', 'Ortiz', 'Pruitt', 'Quinn', 'Reyes', 'Sandhu', 'Tran', 'Ueda', 'Vance'];
const LEAD_DATES = ['Mon, Oct 12', 'Tue, Oct 13', 'Thu, Oct 15'];
const LEAD_ROWS = Array.from({ length: 189 - TUTOR_ROWS.length }, (_, i) => {
    const name = `${FIRST[i % FIRST.length]} ${LAST[(i * 7) % LAST.length]}`;
    return [`lead-${i}`, name, i % 9 === 0 ? 'needs' : null, LEAD_DATES[i % LEAD_DATES.length]];
});

export const LEAD_STUDENTS = [...TUTOR_ROWS, ...LEAD_ROWS].map(student);

/** The page's line under its title, by who is signed in. */
export const STUDENTS_SUBTITLES = {
    tutor: 'Everyone you have tutored this semester.',
    lead: 'Students across the groups you lead this semester.',
};

/** The lead tutor signed in on the lead view. */
export const LEAD_TUTOR = { id: 'maya-lead', name: 'Maya R.', role: 'Lead' };

/** How many students a page lists before the pager shows. */
export const STUDENTS_PAGE_SIZE = 50;
