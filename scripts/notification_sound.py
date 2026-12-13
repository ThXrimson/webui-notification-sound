import os

import gradio as gr
from modules import scripts, script_callbacks, shared


extension_dir = scripts.basedir()
default_sound_filename = "notification.mp3"


def on_ui_settings():
    section = ("notification-sound", "Notification Sound")

    webui_root = os.path.dirname(extension_dir)
    sounds_rel = os.path.relpath(
        os.path.join(extension_dir, "sounds"),
        webui_root,
    ).replace("\\", "/")

    shared.opts.add_option(
        "notification_sound_enabled",
        shared.OptionInfo(
            True,
            "Enable notification sound on task completion",
            section=section,
        ),
    )

    shared.opts.add_option(
        "notification_sound_volume",
        shared.OptionInfo(
            0.8,
            "Notification volume (0.0 - 1.0)",
            gr.Slider,
            {"minimum": 0, "maximum": 1, "step": 0.1},
            section=section,
        ),
    )

    shared.opts.add_option(
        "notification_sound_file",
        shared.OptionInfo(
            default_sound_filename,
            "Notification sound file (relative to webui root, e.g. notification.mp3)",
            section=section,
        ),
    )

    shared.opts.add_option(
        "notification_sound_builtin_path",
        shared.OptionInfo(
            sounds_rel,
            "Built-in sounds directory (relative to webui root, read-only)",
            section=section,
        ),
    )


script_callbacks.on_ui_settings(on_ui_settings)
