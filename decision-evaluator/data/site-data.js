/* Runtime copy of site-data.json. Edit the JSON first, then regenerate this file (see README.md).
   Loaded with a script tag so the data works over http and when index.html is opened as a file. */
(function (root) {
  root.ET_SITE_DATA = {
  "version": 1,
  "updated": "2026-11-20",
  "notes": "Records with status 'sample' are layout previews only. The public page renders status 'real' (and, for quotes, only those with consent.quote). Use ?showSample=1 to preview sample records with a SAMPLE badge.",
  "testimonials": [
    {
      "id": "sample-quote-1",
      "status": "sample",
      "name": "Sample reviewer",
      "role": "Product manager",
      "community": "",
      "company": "Sample team",
      "rating": null,
      "recommend": null,
      "comments": "Sample comments used only to preview the layout. Not a real review.",
      "quote": "Sample quote used only to preview the layout. Not a real review.",
      "consent": {
        "share": true,
        "quote": true,
        "tag": false
      },
      "mediaUrl": ""
    },
    {
      "id": "sample-quote-2",
      "status": "sample",
      "name": "Sample reviewer",
      "role": "Design lead",
      "community": "",
      "company": "Sample team",
      "rating": null,
      "recommend": null,
      "comments": "Second sample comment used only to preview the two-column quote layout. Not a real review.",
      "quote": "Second sample quote used only to preview the layout. Not a real review.",
      "consent": {
        "share": true,
        "quote": true,
        "tag": false
      },
      "mediaUrl": ""
    }
  ],
  "metrics": {
    "reviewsRun": {
      "key": "reviewsRun",
      "status": "sample",
      "value": null,
      "label": "Reviews run",
      "note": ""
    },
    "becameTests": {
      "key": "becameTests",
      "status": "sample",
      "value": null,
      "label": "Reviews that became shipped tests",
      "note": ""
    },
    "teamsPiloted": {
      "key": "teamsPiloted",
      "status": "sample",
      "value": null,
      "label": "Teams piloted",
      "note": ""
    }
  },
  "feedback": [
    {
      "id": "sample-quote-1",
      "status": "sample",
      "name": "Sample reviewer",
      "role": "Product manager",
      "community": "",
      "company": "Sample team",
      "rating": null,
      "recommend": null,
      "comments": "Sample comments used only to preview the layout. Not a real review.",
      "quote": "Sample quote used only to preview the layout. Not a real review.",
      "consent": {
        "share": true,
        "quote": true,
        "tag": false
      },
      "mediaUrl": ""
    },
    {
      "id": "sample-quote-2",
      "status": "sample",
      "name": "Sample reviewer",
      "role": "Design lead",
      "community": "",
      "company": "Sample team",
      "rating": null,
      "recommend": null,
      "comments": "Second sample comment used only to preview the two-column quote layout. Not a real review.",
      "quote": "Second sample quote used only to preview the layout. Not a real review.",
      "consent": {
        "share": true,
        "quote": true,
        "tag": false
      },
      "mediaUrl": ""
    },
    {
      "id": "sample-private-1",
      "status": "sample",
      "name": "Sample tester",
      "role": "Founder",
      "community": "",
      "company": "",
      "rating": null,
      "recommend": null,
      "comments": "Sample private feedback stored in the data layer only. Not a real review, and not shown on the page because quote consent is false.",
      "quote": "",
      "consent": {
        "share": false,
        "quote": false,
        "tag": false
      },
      "mediaUrl": ""
    }
  ],
  "scorecards": [
    {
      "id": "sample-checkout-recovery",
      "status": "sample",
      "title": "Checkout recovery",
      "eyebrow": "Example",
      "baseline": {
        "label": "Baseline",
        "percent": 60,
        "wins": 120,
        "total": 200
      },
      "followUp": {
        "label": "Follow-up",
        "percent": 75,
        "wins": 150,
        "total": 200
      },
      "delta": "+15 percentage points",
      "href": "decision-evaluator.html?demo=retail#business-result",
      "hrefLabel": "View sample report",
      "note": "Numbers already used on the landing page as illustrative checkout data, and in the evaluator's outcome-calculator test. Not a real pilot result."
    }
  ],
  "logos": [
    {
      "id": "sample-logo-1",
      "status": "sample",
      "name": "Sample pilot team",
      "src": "",
      "consent": {
        "share": true,
        "quote": false,
        "tag": true
      }
    },
    {
      "id": "sample-logo-2",
      "status": "sample",
      "name": "Sample pilot team",
      "src": "",
      "consent": {
        "share": true,
        "quote": false,
        "tag": true
      }
    }
  ]
};
})(typeof window !== 'undefined' ? window : globalThis);
