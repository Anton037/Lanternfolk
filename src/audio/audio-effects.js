// Audio parameter ramps and isolated wet effects for each music track.

export function holdParam(param, time) {
  if (param.cancelAndHoldAtTime) {
    param.cancelAndHoldAtTime(time);
  } else {
    const value = param.value;
    param.cancelScheduledValues(time);
    param.setValueAtTime(value, time);
  }
}

export function stopSources(nodes, output, end, offline) {
  const disconnect = () => {
    for (const node of nodes) node.disconnect();
    output.disconnect();
  };
  if (!nodes.length) {
    output.disconnect();
    return;
  }
  if (!offline) nodes[0].onended = disconnect;
  let failed = false;
  for (const node of nodes) {
    try {
      node.stop(end);
    } catch {
      failed = true;
    }
  }
  if (failed) disconnect();
}

export function replaceMusicEffects(engine, seconds, fade = 0) {
  const { ctx, mus, musicImpulse } = engine;
  const now = ctx.currentTime;
  const end = now + fade;
  const previous = engine.musicEffects;
  if (previous) {
    for (const out of previous.outputs) {
      holdParam(out.gain, now);
      out.gain.linearRampToValueAtTime(0, end);
    }
    holdParam(previous.feedback.gain, now);
    previous.feedback.gain.linearRampToValueAtTime(0, end);
    if (!engine.offline) {
      setTimeout(
        () => {
          for (const node of previous.nodes) node.disconnect();
        },
        fade * 1000 + 40,
      );
    }
  }

  const output = (level) => {
    const node = ctx.createGain();
    node.gain.value = level;
    node.connect(mus);
    return node;
  };
  const delay = ctx.createDelay(1);
  delay.delayTime.value = seconds;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.32;
  const echoOut = output(1);
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(echoOut);
  const nodes = [delay, feedback, echoOut];
  const outputs = [echoOut];
  engine.delay = delay;

  if (musicImpulse) {
    const input = ctx.createGain();
    const verb = ctx.createConvolver();
    verb.buffer = musicImpulse;
    const verbOut = output(0.5);
    input.connect(verb);
    verb.connect(verbOut);
    outputs.push(verbOut);
    nodes.push(input, verb, verbOut);
    engine.verbIn = input;
  }
  engine.musicEffects = { feedback, nodes, outputs };
}
