"""Build the similarity construction with Manim Community (Cairo).
manim render --media_dir /tmp/study-manim -r 960,480 --fps 24 assets/manim/trig_similarity.py Similarity
"""
from math import atan, tan
from manim import (
    DOWN, LEFT, RIGHT, UP, Angle, Create, Dot, FadeIn, Line,
    Polygon, RightAngle, Scene, Text, config,
)

config.frame_width = 10
config.frame_height = 5
config.background_color = "#ffffff"

EARTH = "#985010"
INK = "#233c49"
TEAL = "#087564"
FILL = "#d2ebe5"
VIOLET = "#694790"


def ray_tip(anchor, toward, scale):
    return anchor + (toward - anchor) * scale


def triangle(origin, base, phi):
    b = origin + base * RIGHT
    c = b + (base * tan(phi)) * UP
    return origin, b, c


def base_label(a, b, label):
    return Text(label, font_size=43, color=INK).next_to(
        Line(a, b), DOWN, buff=0.20
    )


def arc_at(a, b, c, size):
    return Angle(Line(a, b), Line(a, c), radius=size, color=EARTH, stroke_width=4)


def square_at(a, b, c, size):
    return RightAngle(Line(b, a), Line(b, c), length=size, color=VIOLET, stroke_width=4)


class Similarity(Scene):
    def construct(self):
        phi = atan(0.58)
        # Equal base lengths use the same diagram scale.
        a, b, c = triangle(4 * LEFT + 1.15 * DOWN, 3.05, phi)
        d, e, f = triangle(0.45 * RIGHT + 1.15 * DOWN, 3.05, phi)
        original = Polygon(a, b, c, fill_color=FILL, fill_opacity=1, stroke_color=TEAL)
        original_base = Line(a, b, color=INK, stroke_width=5)
        self.add(original, original_base, arc_at(a, b, c, 0.53), square_at(a, b, c, 0.24), base_label(a, b, "3"))
        baseline = Line(d, e, stroke_width=5, color=INK)
        self.play(Create(baseline), FadeIn(base_label(d, e, "3")), run_time=0.8)
        diagonal = Line(d, ray_tip(d, f, 1.14), color=EARTH, stroke_width=4)
        self.play(Create(diagonal), Create(arc_at(d, e, f, 0.53)), run_time=1.1)
        vertical = Line(e, ray_tip(e, f, 1.22), color=VIOLET, stroke_width=4)
        self.play(Create(vertical), Create(square_at(d, e, f, 0.24)), run_time=1.0)
        self.play(
            FadeIn(Polygon(d, e, f, fill_color=FILL, fill_opacity=0.7, stroke_color=TEAL)),
            FadeIn(Dot(f, color=INK, radius=0.074)),
            run_time=0.65,
        )
        self.add(baseline, arc_at(d, e, f, 0.53), square_at(d, e, f, 0.24), Dot(f, color=INK, radius=0.074))
        self.wait(1.15)
