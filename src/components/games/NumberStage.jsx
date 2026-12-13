import { useMemo, useLayoutEffect, useRef } from 'react';
import ToyStage from '../shared/ToyStage.jsx';
import { toolkit, podium } from '../shared/toyParts.js';
import { toy, surveyModel, sumModel } from './numberToys.js';
import './numberStage.css';
export function Welcome({ counting }) {
  const model = useMemo(
    () => () => {
      const k = toolkit();
      podium(k, -1.63, 2.7);
      const team = (counting ? ['planet', 'star', 'firefly'] : ['apple', 'star', 'flower']).map((name, i) => {
        const m = toy(k, k.group, name);
        m.position.set((i - 1) * 2.12, i === 1 ? 0.35 : -0.3, i === 1 ? 0.5 : 0);
        m.scale.setScalar(i === 1 ? 1.73 : 1);
        return m;
      });
      return {
        ...k,
        width: 6.95,
        height: 5.1,
        pose(t, still) {
          team.forEach((m, i) => {
            m.rotation.y = 0.28 * Math.sin(t / 500 + i);
            if (!still) m.position.y = Math.sin(t / 400 + i) * 0.14 + (i === 1 ? 0.35 : -0.3);
          });
          return t < 5000;
        },
      };
    },
    [counting],
  );
  return (
    <div className="orbit-welcome">
      <ToyStage name="welcome" model={model} turnable label="Turn the star and its friends" />
    </div>
  );
}
export function Survey({ round, taps }) {
  const model = useMemo(() => () => surveyModel(round, taps), [round, taps]);
  return (
    <div className="orbit-survey">
      <ToyStage name="counting" model={model} label={round.scene.title} />
    </div>
  );
}
export function Sum({ question, joined, solved }) {
  const prior = useRef(null);
  const model = useMemo(
    () => () => sumModel(question, joined, solved, prior.current === question.id && !joined),
    [question, joined, solved],
  );
  useLayoutEffect(() => {
    prior.current = joined ? question.id : null;
  }, [question.id, joined]);
  return (
    <ToyStage
      name="addition"
      model={model}
      label={
        question.type === 'bond'
          ? 'Match the two colours to the whole'
          : joined
            ? 'Count all the objects together'
            : 'Count the two groups'
      }
    />
  );
}
