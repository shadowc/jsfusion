import { Runtime, Component } from '../dist/runtime.min';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import StandardComponent from './components/basic-component';
import CounterComponent from './components/counter-component';
import { assertStartLogsError } from './helpers/assert-start-logs-error';

import './helpers/mutation-observer-mock';

let JsFusion;

beforeAll(() => {
    expect(Runtime).not.toBe(null);
    expect(Component).not.toBe(null);

    JsFusion = new Runtime();

    expect(typeof(JsFusion.version)).toBe('string');
});

it('Can import and use the Runtime object, it exposes the version in package.json', () => {
    const packageVersion = JSON.parse(readFileSync(resolve('./package.json')).toString()).version;

    expect(JsFusion.version).toEqual(packageVersion);
});

it('Can create and register a component', () => {
    JsFusion.registerComponent('standardComponent', StandardComponent);

    expect(JsFusion.components['standardComponent']).not.toBeUndefined();
    expect(JsFusion.components['standardComponent']).toBe(StandardComponent);
});

it('Keeps running when an attribute results in an error', () => {
    JsFusion.registerComponent('counter', CounterComponent);

    const observe = vi.spyOn(JsFusion.mutationObserver, 'observe');

    document.body.innerHTML = `
<div data-component="nonExistentComponent"></div>
<div data-component="counter">
    <span data-bind="text:counter.otherText"></span>
    <span id="counter" data-bind="text:counter.counter"></span>
</div>`;

    assertStartLogsError(JsFusion);

    expect(JsFusion.componentRegistry.length).toBe(1);
    expect(document.getElementById('counter').innerText).toBe(0);
    expect(observe).toHaveBeenCalled();
});
