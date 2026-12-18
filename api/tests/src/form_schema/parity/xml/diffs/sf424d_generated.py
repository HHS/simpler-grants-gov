"""The generated SF-424D assurances' XML mapping against SF424D-V1.1.xsd.

The hand-written twin, sf424d, isn't in the XML parity suite.
"""

from ..harness.form_diff import FormDiff

DIFF = FormDiff(module="sf424d_generated")
