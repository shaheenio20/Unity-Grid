// Prints a snapshot of the university's public faculty directory as JSON.
const base = "https://metrouni.edu.bd";
const departments = [
  ["CSE", "Computer Science & Engineering", "department-of-computer-science-engineering"],
  ["SWE", "Software Engineering", "department-of-software-engineering"],
  ["DS", "Data Science", "department-of-data-science"],
  ["EEE", "Electrical & Electronic Engineering", "department-of-electrical-electronic-engineering"],
  ["BBA", "Business Administration", "department-of-business-administration"],
  ["ECO", "Economics", "department-of-economics"],
  ["LAW", "Law & Justice", "department-of-law-justice"],
  ["ENG", "English", "department-of-english"],
];
const decode = (value) => value.replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/\s+/g, " ").trim();
const snapshot = await Promise.all(departments.map(async ([code, name, slug]) => {
  const response = await fetch(`${base}/sites/faculty-members/${slug}`);
  if (!response.ok) throw new Error(`Faculty page ${slug} returned ${response.status}`);
  const html = await response.text();
  const members = [...html.matchAll(/<div class="team-card\b[\s\S]*?(?=<div class="col-md-4 col-sm-6"|<\/main>)/g)].map(([card]) => {
    const photo = card.match(/<img\s+[^>]*src="([^"]+)"/i)?.[1];
    const url = card.match(/<a\s+href="([^"]+)"[^>]*class="text-decoration-none w-100"/i)?.[1];
    const memberName = card.match(/<span class="team-name">([\s\S]*?)<\/span>/i)?.[1];
    const designation = card.match(/<div class="team-desc">([\s\S]*?)<\/a>/i)?.[1];
    if (!memberName || !url) throw new Error(`Unexpected faculty card on ${slug}`);
    return { name: decode(memberName), designation: decode(designation || ""), photo: photo ? new URL(photo, base).href : "", profileUrl: new URL(url, base).href };
  });
  if (!members.length) throw new Error(`No faculty found on ${slug}; page format may have changed`);
  return { code, name, sourceUrl: `${base}/sites/faculty-members/${slug}`, members };
}));
process.stdout.write(JSON.stringify(snapshot, null, 2));
