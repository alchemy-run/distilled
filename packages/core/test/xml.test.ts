import assert from "node:assert/strict";
import * as Effect from "effect/Effect";
import { describe, it } from "vitest";
import { escapeXml, parseXml, parseXmlOrThrow, XmlParseError } from "../src/xml.ts";
import {
  parseXmlReference,
  XmlParseError as ReferenceXmlParseError,
} from "./fixtures/xml/reference-parser.ts";
import fixtures from "./fixtures/xml/upstream-validator.json" with { type: "json" };

function parse(xml: string) {
  // Compare the wire values independently of the null prototypes used for safety.
  return JSON.parse(JSON.stringify(parseXmlOrThrow(xml)));
}

describe("upstream fast-xml-parser validation corpus", () => {
  for (const [index, fixture] of fixtures.entries()) {
    it(`${index}: ${fixture.name}`, () => {
      if (fixture.parserValid ?? fixture.valid) {
        assert.doesNotThrow(() => parseXmlOrThrow(fixture.xml));
      } else {
        assert.throws(() => parseXmlOrThrow(fixture.xml), XmlParseError);
      }
    });
  }
});

describe("XML object format", () => {
  it("keeps primitives as strings and groups repeated children", () => {
    assert.deepEqual(parse("<R><x>001</x><x>false</x><x>1e3</x><empty/><empty></empty></R>"), {
      R: { x: ["001", "false", "1e3"], empty: ["", ""] },
    });
  });

  it("preserves namespace names, attributes, and text with attributes", () => {
    assert.deepEqual(
      parse('<ns:R xmlns:ns="urn:r"><ns:x ns:id="01">value</ns:x><empty a=""/></ns:R>'),
      {
        "ns:R": {
          "@_xmlns:ns": "urn:r",
          "ns:x": { "@_ns:id": "01", "#text": "value" },
          empty: { "@_a": "" },
        },
      },
    );
  });

  it("preserves string whitespace, including attribute and CDATA values", () => {
    assert.deepEqual(
      parse(
        '<R><Key> key </Key><blank> \t </blank><x a=" b "> text </x><c><![CDATA[ c ]]></c></R>',
      ),
      {
        R: {
          Key: " key ",
          blank: " \t ",
          x: { "@_a": " b ", "#text": " text " },
          c: " c ",
        },
      },
    );
  });

  it("discards layout-only container text but preserves mixed content", () => {
    assert.deepEqual(parse("<R>\n  <x/>\n  <y/>\n</R>"), {
      R: { x: "", y: "" },
    });
    assert.deepEqual(parse("<R>Hello <b>world</b> !</R>"), {
      R: { b: "world", "#text": "Hello  !" },
    });
    assert.deepEqual(parse("<R><![CDATA[ ]]><b/></R>"), {
      R: { b: "", "#text": " " },
    });
  });

  it("decodes predefined and numeric entities exactly once", () => {
    assert.deepEqual(parse('<R a="&quot;&apos;&#9;">&amp;&lt;&gt;&#65;&#x1F600;&amp;lt;</R>'), {
      R: { "@_a": "\"'\t", "#text": "&<>A😀&lt;" },
    });
  });

  it("normalizes literal line endings and attribute whitespace, not character references", () => {
    assert.deepEqual(parse('<R a="x\r\ny\tz\r&#13;&#10;&#9;">a\r\nb\rc&#13;</R>'), {
      R: { "@_a": "x y z \r\n\t", "#text": "a\nb\nc\r" },
    });
  });

  it("joins CDATA and text without decoding CDATA entities", () => {
    assert.deepEqual(parse("<R>a<![CDATA[<b>&amp;]]><![CDATA[c]]>d&amp;</R>"), {
      R: "a<b>&amp;cd&",
    });
    assert.deepEqual(parse("<R><![CDATA[]]></R>"), { R: "" });
  });

  it("ignores declarations, comments and processing instructions", () => {
    assert.deepEqual(
      parse(
        '\uFEFF<?xml version="1.0" encoding="UTF-8" standalone="yes"?><!--before--><?before a?><R>a<!--ignored--><?in x?>b</R><?after?><!--after-->',
      ),
      { R: "ab" },
    );
  });

  it("supports XML Unicode names", () => {
    assert.deepEqual(parse('<根 é="oui"><𐀀>😀</𐀀><á/></根>'), {
      根: { "@_é": "oui", 𐀀: "😀", á: "" },
    });
  });

  it("accepts empty HTTP bodies", () => {
    for (const xml of ["", " \r\n\t", "\uFEFF"]) assert.deepEqual(parse(xml), {});
  });

  it("stores prototype-related names as own data properties", () => {
    const result = parseXmlOrThrow(
      "<__proto__><constructor>one</constructor><constructor>two</constructor><__proto__>safe</__proto__><toString/></__proto__>",
    );
    const root = result.__proto__;
    // Parsed objects inherit nothing: their prototype has no prototype.
    for (const object of [result, root]) {
      assert.equal(Object.getPrototypeOf(Object.getPrototypeOf(object)), null);
      assert.equal(Object.getOwnPropertyNames(Object.getPrototypeOf(object)).length, 0);
      assert.equal("hasOwnProperty" in (object as object), false);
    }
    assert.deepEqual(
      JSON.parse(JSON.stringify(root)),
      JSON.parse('{"constructor":["one","two"],"__proto__":"safe","toString":""}'),
    );
    assert.equal(Object.hasOwn(Object.prototype, "safe"), false);
  });

  it("round trips escaped strings", () => {
    for (const text of [
      ' <tag a="x">&\'😀 ',
      "",
      "false",
      "001",
      "&#13;",
      "\t\n",
      "\r",
      "a\r\nb",
    ]) {
      assert.deepEqual(parse(`<R>${escapeXml(text)}</R>`), { R: text });
      assert.deepEqual(parse(`<R a="${escapeXml(text)}"/>`), { R: { "@_a": text } });
    }
  });

  it("handles large lists without recursion", () => {
    const result = parse(`<R>${'<item a="1">value</item>'.repeat(10_000)}</R>`);
    assert.equal(result.R.item.length, 10_000);
    assert.deepEqual(result.R.item[9_999], { "@_a": "1", "#text": "value" });
  });
});

describe("malformed and unsupported XML", () => {
  const invalid = [
    '<R a="1"a="2"/>',
    '<R a="<"/>',
    '<R a="&bad;"/>',
    "<R a=1/>",
    '<R a="1" a="2"/>',
    "<R/ >",
    "< R/>",
    "<R></ R>",
    "<R></R x>",
    "<R>]]></R>",
    "<R>&</R>",
    "<R>&amp</R>",
    "<R>&nope;</R>",
    "<R>&#0;</R>",
    "<R>&#xD800;</R>",
    "<R>&#x110000;</R>",
    "<R>&#xFFFE;</R>",
    "<R>&#-1;</R>",
    "<R>&#X41;</R>",
    "<R>&#x;</R>",
    "<R>&#;</R>",
    "<R>\u0000</R>",
    "<R>\u000B</R>",
    "<R>\uD800</R>",
    "<R>\uDC00</R>",
    "<R>\uFFFE</R>",
    "<R>\uFFFF</R>",
    "<R><!--a--b--></R>",
    "<R><!--a---></R>",
    "<R><!--",
    "<R><![CDATA[",
    "<![CDATA[x]]><R/>",
    "<R/><![CDATA[x]]>",
    "<R><?pi",
    "<R><?1bad?></R>",
    "<R><?pi!?></R>",
    '<?XML version="1.0"?><R/>',
    "<?xml?><R/>",
    '<?xml version="1.1"?><R/>',
    '<?xml encoding="UTF-8"?><R/>',
    '<?xml version="1.0" junk="x"?><R/>',
    '<R><?xml version="1.0"?></R>',
    '<!--x--><?xml version="1.0"?><R/>',
    '<?xml version="1.0"?>',
    "<!--only-->",
    "<!DOCTYPE R><R/>",
    '<!DOCTYPE R SYSTEM "file:///etc/passwd"><R/>',
    '<!DOCTYPE R [<!ENTITY a "&a;">]><R>&a;</R>',
    "<R/><R/>",
    "before<R/>",
    "<R/>after",
    "<R><x></R>",
    "<R>",
    "<",
    '<R a="',
    "<R a",
    "<R a=",
    "<R ",
    "</R>",
    "<1bad/>",
    '<R\u00A0a="x"/>',
  ];
  for (const xml of invalid) {
    it(`rejects ${JSON.stringify(xml)}`, () => {
      assert.throws(
        () => parseXmlOrThrow(xml),
        (error) => {
          assert.ok(error instanceof XmlParseError);
          assert.ok(error.offset >= 0 && error.offset <= xml.length);
          return true;
        },
      );
    });
  }

  it("reports original input offsets and CRLF-aware line numbers", () => {
    const xml = "<R>\r\n&bad;</R>";
    assert.throws(
      () => parseXmlOrThrow(xml),
      (error) => {
        assert.ok(error instanceof XmlParseError);
        assert.equal(error.offset, 5);
        assert.equal(error.line, 2);
        assert.equal(error.column, 1);
        return true;
      },
    );
  });

  it("enforces depth and input length limits", () => {
    assert.doesNotThrow(() => parseXmlOrThrow("<a><b/></a>", { maxDepth: 2 }));
    assert.throws(() => parseXmlOrThrow("<a><b/></a>", { maxDepth: 1 }), XmlParseError);
    assert.doesNotThrow(() => parseXmlOrThrow("<a/>", { maxLength: 4 }));
    assert.throws(() => parseXmlOrThrow("<a/>", { maxLength: 3 }), XmlParseError);
    assert.throws(() => parseXmlOrThrow("<a/>", { maxDepth: NaN }), XmlParseError);
    assert.throws(() => parseXmlOrThrow("<a/>", { maxLength: -1 }), XmlParseError);
    const nested = "<a>".repeat(2_000) + "</a>".repeat(2_000);
    assert.throws(() => parseXmlOrThrow(nested), XmlParseError);
    assert.doesNotThrow(() => parseXmlOrThrow(nested, { maxDepth: 2_000 }));
  });

  it("exposes parser failures through Effect's typed channel", () => {
    const result = Effect.runSync(Effect.flip(parseXml("<R>")));
    assert.ok(result instanceof XmlParseError);
    assert.match(result.message, /Unclosed element/);
  });

  it("can execute the same lazy Effect repeatedly", () => {
    const effect = parseXml("<R>ok</R>");
    assert.equal(Effect.runSync(effect).R, "ok");
    assert.equal(Effect.runSync(effect).R, "ok");
  });
});

describe("parser fast paths", () => {
  /** The value or error of a parser, comparable across parsers. */
  const outcome = (parser: (xml: string) => unknown, xml: string) => {
    try {
      return { value: JSON.stringify(parser(xml)) };
    } catch (error) {
      return {
        error:
          error instanceof XmlParseError || error instanceof ReferenceXmlParseError
            ? error.message
            : String(error),
      };
    }
  };
  const same = (xml: string) =>
    assert.deepEqual(
      outcome(parseXmlOrThrow, xml),
      outcome(parseXmlReference, xml),
      JSON.stringify(xml),
    );

  it("matches the reference parser on the upstream corpus", () => {
    for (const fixture of fixtures) same(fixture.xml);
  });

  it("matches the reference parser on generated documents and their corruptions", () => {
    // Deterministic generator over the constructs both paths handle and the
    // ones only the full parser does (comments, CDATA, PIs, non-ASCII names).
    let seed = 1;
    const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const pick = <A>(xs: ReadonlyArray<A>): A => xs[Math.floor(random() * xs.length)]!;
    const names = [
      "a",
      "B",
      "x:y",
      "_n",
      "item",
      "member",
      "__proto__",
      "Name1",
      "k-v.w",
      "é",
      "#",
    ];
    const texts = [
      "",
      " ",
      "v",
      " x ",
      "a&amp;b",
      "&lt;&gt;&quot;&apos;",
      "&#65;&#x42;",
      "&bad;",
      "&#0;",
      "l\r\nm",
      "t\rn",
      "\t",
      "]]>",
      "😀",
      "&",
      "x>y",
      "\u0001",
    ];
    const attrValues = [
      '"1"',
      "'2'",
      '" a\tb "',
      '"x&amp;y"',
      '"<"',
      '"&#10;"',
      "noquote",
      '"\r\n"',
    ];
    const element = (depth: number): string => {
      const name = pick(names);
      let attrs = "";
      for (let i = Math.floor(random() * 3); i > 0; i--) {
        attrs += `${pick([" ", "\n", "  "])}${pick(names)}${pick(["=", " = "])}${pick(attrValues)}`;
      }
      if (random() < 0.25) return `<${name}${attrs}${pick(["/>", " />"])}`;
      let body = "";
      for (let i = Math.floor(random() * 4); i > 0; i--) {
        const r = random();
        if (depth < 4 && r < 0.5) body += element(depth + 1);
        else if (r < 0.85) body += pick(texts);
        else body += pick(["<!-- c -->", "<![CDATA[ d ]]>", "<?pi x?>"]);
      }
      return `<${name}${attrs}>${body}</${pick([name, name, name, "other"])}${pick(["", " "])}>`;
    };
    const prologs = [
      "",
      '<?xml version="1.0"?>',
      '<?xml version="1.0" encoding="UTF-8"?>\n',
      "\uFEFF",
      " ",
      "<?xml version='2.0'?>",
      "<!DOCTYPE r>",
    ];
    for (let i = 0; i < 3000; i++) {
      const xml = pick(prologs) + element(0) + pick(["", " ", "\n", "<x/>", "t"]);
      same(xml);
      // Truncations and single-character corruptions
      same(xml.slice(0, Math.floor(random() * xml.length)));
      const at = Math.floor(random() * xml.length);
      same(xml.slice(0, at) + pick(["<", ">", "&", '"', "/", " ", "\u0000"]) + xml.slice(at + 1));
    }
  });

  it("matches the reference parser under depth and length limits", () => {
    for (const maxDepth of [1, 2, 3]) {
      const xml = "<a><b><c/></b></a>";
      assert.deepEqual(
        outcome((x) => parseXmlOrThrow(x, { maxDepth }), xml),
        outcome((x) => parseXmlReference(x, { maxDepth }), xml),
      );
    }
  });
});
