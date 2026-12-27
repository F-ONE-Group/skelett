"""What a backend takes from the machine it runs on, which a test or a simulation
replaces: the clock, and the randomness behind ids, tokens and salts. Nothing else of
skelett reads the machine's clock or draws randomness, and an app's own code asks here
too, so one replacement reaches both."""

from skelett.ports.clock_port import ClockPort
from skelett.ports.random_port import RandomPort

__all__ = ["ClockPort", "RandomPort"]
