import { useContext, useLayoutEffect } from 'react';
import useHydrated from '../hooks/useHydrated';
import { buildSeo, seoTagList, safeJson } from '../seo/meta';
import { SeoCollectorContext } from '../seo/collector';

// Tags written into the static HTML by the prerenderer carry `data-seo`. Once
// React has rendered the live tags they are removed, so there are never duplicates.
function useRemovePrerenderedTags(active) {
    useLayoutEffect(() => {
        if (active) document.querySelectorAll('[data-seo]').forEach((el) => el.remove());
    }, [active]);
}

/**
 * Page title, description, canonical URL, social sharing tags and structured data.
 * React 19 places <title>, <meta> and <link> in the document <head>.
 */
export default function SEO(props) {
    const collect = useContext(SeoCollectorContext);
    const hydrated = useHydrated();
    const seo = buildSeo(props);
    useRemovePrerenderedTags(hydrated && !collect);

    if (collect) {
        collect(seo);
        return null;
    }
    // The prerendered HTML already has these tags; render ours once hydration is done.
    if (!hydrated) return null;

    return (
        <>
            <title>{seo.title}</title>
            {seoTagList(seo).map(({ tag: Tag, attrs }) => (
                <Tag key={`${attrs.name || attrs.property || attrs.rel}`} {...attrs} />
            ))}
            {seo.jsonLd.map((data, index) => (
                <script
                    key={index}
                    type="application/ld+json"
                    // Safe: safeJson escapes "<" so the content cannot close the tag.
                    dangerouslySetInnerHTML={{ __html: safeJson(data) }}
                />
            ))}
        </>
    );
}
