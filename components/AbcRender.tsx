import React, { useEffect, useState } from 'react'
import { Editor as AbcEditor } from 'abcjs'

interface AbcRenderProps {
  abc: string
}

export default function AbcRender(props: AbcRenderProps) {
  const [abcEditor, setAbcEditor] = useState<null | AbcEditor>(null)
  useEffect(() => {
    let unmounted = false
    const abcjsInit = async () => {
      const abcjs = await import("abcjs");
      // The reader may have left the page while abcjs was loading.
      if (unmounted) return
      const abc_editor = new abcjs.Editor("abc", { 
        canvas_id: "paper", 
        warnings_id:"warnings",
        // Shrink the score to fit narrow screens instead of cutting it.
        abcjsParams: { responsive: "resize" },
      });
      setAbcEditor(abc_editor)
    };
    abcjsInit();
    return () => {
      unmounted = true
    }
  }, []);

  useEffect(() => {
    if (abcEditor) {
      // FIXME: just to rerender the editor with the new 
      abcEditor.paramChanged({})
    }
  }, [props.abc, abcEditor])

  return (
    <>
      <textarea
        style={{visibility:"hidden"}}
        id="abc"
        readOnly
        value={props.abc}
      />
      <div id="warnings"></div>
      {/* 770px is the natural width of the score, so it never grows past it. */}
      <div style={{ maxWidth: 770 }}>
        <div id="paper"></div>
      </div>
      {/* <div id="audio"></div><button className="activate-audio">Activate Audio</button>
      <div id="midi-download"></div>
      <button className="start">Start</button> */}
    </>
  )
}
