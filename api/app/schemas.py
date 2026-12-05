from pydantic import BaseModel, Field, field_validator


class ProfileBody(BaseModel):
    education: str = ""
    companies: list[str] = Field(default_factory=list)
    skills: list[str] = Field(default_factory=list)
    interests: list[str] = Field(default_factory=list)
    target_role: str = ""
    experience: str = ""
    cities: list[str] = Field(default_factory=list)
    stages: list[str] = Field(default_factory=list)
    links: dict[str, str] = Field(default_factory=dict)


class ProfileIn(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    email: str
    resume_text: str = ""
    profile: ProfileBody

    @field_validator("email")
    @classmethod
    def _valid_email(cls, value: str) -> str:
        value = value.strip().lower()
        if "@" not in value or "." not in value.split("@")[-1]:
            raise ValueError("Enter a valid email")
        return value


class DraftValidateIn(BaseModel):
    user_id: str
    startup_id: str
    body: str


class OutreachIn(BaseModel):
    user_id: str
    startup_id: str
    subject: str = ""
    body: str = ""
    tone: str = "direct"
    status: str = "to_contact"

    @field_validator("status")
    @classmethod
    def _valid_status(cls, value: str) -> str:
        if value not in {"to_contact", "contacted", "replied"}:
            raise ValueError("Unknown status")
        return value

    @field_validator("tone")
    @classmethod
    def _valid_tone(cls, value: str) -> str:
        if value not in {"direct", "warm", "formal"}:
            raise ValueError("Unknown tone")
        return value


class OutreachPatch(BaseModel):
    status: str | None = None
    notes: str | None = None
    followup: bool = False

    @field_validator("status")
    @classmethod
    def _valid_status(cls, value: str | None) -> str | None:
        if value is not None and value not in {"to_contact", "contacted", "replied"}:
            raise ValueError("Unknown status")
        return value
