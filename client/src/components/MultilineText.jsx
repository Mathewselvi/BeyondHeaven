import { Fragment } from 'react';

/**
 * Renders text typed in the admin panel with its line breaks kept.
 * (Previously this used dangerouslySetInnerHTML, which let any HTML or script in
 * the text run on the public site.)
 */
export default function MultilineText({ text }) {
    const lines = String(text || '').split(/\r?\n/);
    return lines.map((line, index) => (
        <Fragment key={index}>
            {line}
            {index < lines.length - 1 && <br />}
        </Fragment>
    ));
}
