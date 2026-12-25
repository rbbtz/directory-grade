# Directory Grade

**Medicare wants health plans to grade their own doctor directories. Under the proposed formula, one in four listed doctors could be out of network and the directory would still get an A.**

**[Open the live demo](https://rbbtz.github.io/directory-grade/)**

![A pale blue phone book page with a quarter of the listings crossed out in green pen, beside a large letter A](docs/screenshot.png)

---

## The problem

People choose a health plan because their doctor is listed. Then they call and learn the doctor moved, retired or never took the plan.

Medicare checked 18,852 listings from 142 organizations between 2022 and 2024. It found [at least one error in 44.29 percent](https://public-inspection.federalregister.gov/2026-21420.pdf). A law signed in February 2026 requires Medicare Advantage plans to check listings every 90 days and publish an accuracy score. In October 2026 the agency proposed how the score would work.

Plans now need to know three things: how they would score, what the score hides and which offices to call first.

## What I found

**The grade can hide the error that matters most.** Being in the network is worth 40 of 100 points. If a quarter of the doctors are out of network and everything else is right, the score is 90. That is an A. [Others have noticed this weakness too](https://www.brandywine.consulting/insights/provider-directory).

**Two federal lists do not agree on where doctors work.** The proposal would let plans use the national provider registry for their 90-day checks, though not for the score. I compared the registry with Medicare's own public listing for 1,646,912 clinicians:

| Result | Clinicians | Share |
|---|---|---|
| No ZIP code in common | 602,769 | 37% |
| No street address in common | 753,660 | 46% |
| No ZIP code, city or phone number in common | 461,438 | 28% |
| Registry shows only other states | 114,296 | 7% |

It is worst for speech therapy (61%) and high for mental health care (41% to 53%). It is not only old entries. Among those updated in 2026, 31 percent still share no ZIP code.

A mismatch does not say which list is wrong. It says that checking one against the other is not enough.

## Who it is for

**Primary user:** a provider data manager at a health plan.

**Job to be done:** with a limited number of calls this week, tell me which listings to check first and what they do to our grade.

## What it does

| Part | What it is for |
|---|---|
| Grade | The proposed formula with every weight adjustable by accuracy |
| Usable listings | The share a patient could act on, which the grade does not show |
| How sure is the grade | A score from 200 calls is a range. This shows it, and how many calls would settle the letter |
| Yearly check | Finds errors that need no phone call, then draws the sample |
| Agreement data | Where a registry check is least reliable |
| Call list | Puts the most doubtful listings first |
| [`check_directory.py`](scripts/check_directory.py) | Checks a real directory against the live registry, with no key and no extra packages |

```
python3 scripts/check_directory.py directory.csv results.json
```

Load `results.json` on the page to see the call list.

**The yearly check** takes a directory as a CSV. It finds provider numbers that cannot be real, PO boxes listed as offices, incomplete phone numbers, phone numbers shared by many offices, repeats and listings past 90 days. Then it draws a random sample with 35 percent in mental health and substance use care, as the proposal asks. The file stays in the browser.

## How it works

- [`src/grade.js`](src/grade.js) holds the formula. A test reproduces the worked example in the proposal: 73 percent, a C.
- [`sql/agreement.sql`](sql/agreement.sql) holds the comparison. A clinician counts as a match when any of their Medicare offices matches any of their registry offices, so the figures lean toward agreement. The registry's second office file is included.
- The call list ranks by the proposal's weights. An old registry entry counts for half, because the registry may be the one that is wrong.

## Why it looks this way

The page is a phone book corrected in ballpoint. It shows 100 invented listings beside the letter grade, so the gap between the two is plain: the grade is an A while a quarter of the page is crossed out. The typeface is Public Sans, which the US government made for its own sites.

The colors come from one set in _A Dictionary of Color Combinations_, which Sanzo Wada began in the 1930s. Every project of mine uses the same set.

## Limits

- **The rule is a proposal.** Weights and methods may change.
- A registry check cannot tell whether a doctor takes a plan or new patients. Only the office or the plan's own records can.
- The range around the score assumes a simple random sample and uses the accuracy you set. Treat it as a planning figure.
- Which listings count as mental health care is read from the specialty name.
- Address matching compares the street number and ZIP code. It can miss the same building written two ways, which is why the headline figure uses the ZIP code alone.
- The usable share assumes errors fall evenly. Real errors cluster.
- The ranking has not been tested against real phone calls.
- The 60 listings on the page are invented. The published data holds totals only and names no clinician.

## How I would measure it

These are proposed measures. The project has not been tested with users yet.

- **Outcome:** share of members who reach a listed doctor on the first call
- **Leading signal:** errors found per 100 calls, against calling at random
- **Guardrail:** correct listings removed by mistake

## Data

- [Doctors and Clinicians National Downloadable File](https://data.cms.gov/provider-data/dataset/mj5m-pzi6), December 4, 2026
- [NPPES monthly file](https://download.cms.gov/nppes/NPI_Files.html), through December 13, 2026

## Run it

Download the folder and open `index.html`. There is nothing to install. Run the tests with Node 20 or later and Python 3.9 or later:

```
npm test
```

## About

I'm [Rob Betz](https://github.com/rbbtz), a product manager in Brooklyn. This is an independent project and is not connected to Medicare or any health plan.

MIT License.
