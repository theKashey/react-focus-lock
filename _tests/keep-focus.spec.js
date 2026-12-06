import React from 'react';
import {
  render,
} from '@testing-library/react';
import { expect } from 'chai';
import FocusLock from '../src';
import { deferAction } from '../src/util';

describe('Focus restoration', async () => {
  it('maintains focus on element removal', async () => {
    const { rerender } = render(
      <FocusLock>
        <button type="button" key={1}>btn1</button>
      </FocusLock>,
    );
    //
    expect(document.activeElement.innerHTML).to.be.equal('btn1');

    rerender(
      <FocusLock>
        <button type="button" key={2}>new button</button>
      </FocusLock>,
    );

    // wait
    await new Promise(deferAction);

    expect(document.activeElement.innerHTML).to.be.equal('new button');
  });

  it('handles disabled elements', async () => {
    const { rerender } = render(
      <FocusLock>
        <button type="button">btn1</button>
        <button type="button">btn2</button>
      </FocusLock>,
    );
    //
    expect(document.activeElement.innerHTML).to.be.equal('btn1');


    // https://github.com/jsdom/jsdom/issues/3029 - jsdom does trigger blur on disabled
    document.activeElement.blur();
    document.body.focus();

    rerender(
      <FocusLock>
        <button type="button" disabled>btn1</button>
        <button type="button">btn2</button>
      </FocusLock>,
    );

    // wait
    await new Promise(deferAction);

    expect(document.activeElement.innerHTML).to.be.equal('btn2');
  });

  it('moves focus to the nearest element', async () => {
    render(
      <FocusLock>
        <button type="button">btn1</button>
        <button type="button">btn2</button>
        <button type="button" id="middle-button">btn3</button>
        <button type="button">btn4</button>
        <button type="button">btn5</button>
      </FocusLock>,
    );
    //
    const middleButton = document.getElementById('middle-button');
    middleButton.focus();
    expect(document.activeElement).to.be.equal(middleButton);

    middleButton.parentElement.removeChild(middleButton);
    // wait
    await new Promise(deferAction);

    // btn4 "replaces" bnt3 in visual order
    expect(document.activeElement.innerHTML).to.be.equal('btn4');
  });

  it('moves focus to the nearest element before', async () => {
    render(
      <FocusLock>
        <button type="button">btn1</button>
        <button type="button">btn2</button>
        <button type="button" id="middle-button">btn3</button>
      </FocusLock>,
    );
    //
    const middleButton = document.getElementById('middle-button');
    middleButton.focus();
    expect(document.activeElement).to.be.equal(middleButton);

    middleButton.parentElement.removeChild(middleButton);
    // wait
    await new Promise(deferAction);

    // btn2 is just before bnt3
    expect(document.activeElement.innerHTML).to.be.equal('btn2');
  });

  it('restores focus when the focused element is removed without a focusout event', async () => {
    render(
      <FocusLock>
        <button type="button">btn1</button>
        <button type="button" id="middle-button">btn2</button>
        <button type="button">btn3</button>
      </FocusLock>,
    );

    // Give the deferred activation triggered by the initial focus time to settle, so the
    // removal below is not masked by a pending activation.
    await new Promise(resolve => setTimeout(resolve, 30));

    const middleButton = document.getElementById('middle-button');
    middleButton.focus();
    // Focusing re-schedules activation through the sidecar; let it settle as well.
    await new Promise(resolve => setTimeout(resolve, 30));
    expect(document.activeElement).to.be.equal(middleButton);

    // Safari does not emit focusout when the focused element is removed, and jsdom does not
    // once the pending activations have settled. This mirrors the reported behavior.
    middleButton.parentElement.removeChild(middleButton);
    expect(document.activeElement).to.be.equal(document.body);

    await new Promise(resolve => setTimeout(resolve, 20));

    // btn3 is the closest remaining element, same as the focusout path.
    expect(document.activeElement.innerHTML).to.be.equal('btn3');
  });
});
